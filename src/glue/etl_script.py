import sys
import json
from datetime import datetime
from awsglue.transforms import *
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext
from awsglue.context import GlueContext
from awsglue.job import Job
from pyspark.sql import DataFrame
from pyspark.sql.functions import *
import boto3

# Initialize Glue context
sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)

# Get job parameters
args = getResolvedOptions(sys.argv, [
    'JOB_NAME',
    'ETL_JOB_ID',
    'INPUT_BUCKET',
    'OUTPUT_BUCKET',
    'JOBS_TABLE'
])

job.init(args['JOB_NAME'], args)

# Initialize AWS clients
dynamodb = boto3.client('dynamodb')
s3 = boto3.client('s3')

def update_job_status(job_id, status, **kwargs):
    """Update job status in DynamoDB"""
    update_expression = "SET #status = :status"
    expression_values = {':status': {'S': status}}
    expression_names = {'#status': 'status'}
    
    if kwargs:
        for key, value in kwargs.items():
            update_expression += f", {key} = :{key}"
            if isinstance(value, int):
                expression_values[f':{key}'] = {'N': str(value)}
            else:
                expression_values[f':{key}'] = {'S': str(value)}
    
    try:
        dynamodb.update_item(
            TableName=args['JOBS_TABLE'],
            Key={'jobId': {'S': args['ETL_JOB_ID']}},
            UpdateExpression=update_expression,
            ExpressionAttributeNames=expression_names,
            ExpressionAttributeValues=expression_values
        )
    except Exception as e:
        print(f"Error updating job status: {e}")

def process_parquet_to_json():
    """Main ETL processing function"""
    try:
        # Get job details from DynamoDB
        response = dynamodb.get_item(
            TableName=args['JOBS_TABLE'],
            Key={'jobId': {'S': args['ETL_JOB_ID']}}
        )
        
        if 'Item' not in response:
            raise Exception(f"Job {args['ETL_JOB_ID']} not found")
        
        job_item = response['Item']
        input_location = job_item['inputLocation']['S']
        
        # Extract S3 key from input location
        input_key = input_location.replace(f"s3://{args['INPUT_BUCKET']}/", "")
        
        print(f"Processing file: {input_location}")
        
        # Read parquet file from S3
        input_path = f"s3://{args['INPUT_BUCKET']}/{input_key}"
        df = spark.read.parquet(input_path)
        
        print(f"Read {df.count()} records from parquet file")
        
        # Convert timestamps to string format for JSON compatibility
        for col_name, col_type in df.dtypes:
            if 'timestamp' in col_type.lower():
                df = df.withColumn(col_name, col(col_name).cast("string"))
        
        # Convert DataFrame to JSON format
        output_key = f"processed/{args['ETL_JOB_ID']}/output.json"
        output_path = f"s3://{args['OUTPUT_BUCKET']}/{output_key}"
        
        # Write as single JSON file
        df.coalesce(1).write.mode("overwrite").json(output_path)
        
        # Get the actual output file name (Spark adds part-* prefix)
        s3_response = s3.list_objects_v2(
            Bucket=args['OUTPUT_BUCKET'],
            Prefix=f"processed/{args['ETL_JOB_ID']}/"
        )
        
        json_files = [obj['Key'] for obj in s3_response.get('Contents', []) 
                     if obj['Key'].endswith('.json') and 'part-' in obj['Key']]
        
        if json_files:
            actual_output_key = json_files[0]
            actual_output_location = f"s3://{args['OUTPUT_BUCKET']}/{actual_output_key}"
        else:
            actual_output_location = output_path
        
        record_count = df.count()
        
        # Update job status to completed
        update_job_status(
            args['ETL_JOB_ID'],
            'COMPLETED',
            outputLocation=actual_output_location,
            recordCount=record_count,
            endTime=datetime.now().isoformat()
        )
        
        print(f"Successfully processed {record_count} records")
        print(f"Output location: {actual_output_location}")
        
    except Exception as e:
        error_message = str(e)
        print(f"Error processing file: {error_message}")
        
        # Update job status to failed
        update_job_status(
            args['ETL_JOB_ID'],
            'FAILED',
            errorMessage=error_message,
            endTime=datetime.now().isoformat()
        )
        
        raise e

# Run the ETL process
if __name__ == "__main__":
    process_parquet_to_json()
    job.commit()
