import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as glue from 'aws-cdk-lib/aws-glue';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import { Construct } from 'constructs';

export class EtlPipelineStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '103120251816';

    // S3 Buckets
    const inputBucket = new s3.Bucket(this, `EtlInputBucket${suffix}`, {
      bucketName: `etl-input-bucket-${suffix}`,
      encryption: s3.BucketEncryption.S3_MANAGED,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
        allowedOrigins: ['*'],
        allowedHeaders: ['*'],
      }],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const outputBucket = new s3.Bucket(this, `EtlOutputBucket${suffix}`, {
      bucketName: `etl-output-bucket-${suffix}`,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // DynamoDB Table
    const jobsTable = new dynamodb.Table(this, `EtlJobsTable${suffix}`, {
      tableName: `etl-jobs-${suffix}`,
      partitionKey: { name: 'jobId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Enable auto scaling
    jobsTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });

    jobsTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });

    // IAM Role for Glue Job
    const glueRole = new iam.Role(this, `GlueJobRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('glue.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSGlueServiceRole'),
      ],
    });

    inputBucket.grantReadWrite(glueRole);
    outputBucket.grantReadWrite(glueRole);
    jobsTable.grantReadWriteData(glueRole);

    // Glue Job
    const glueJob = new glue.CfnJob(this, `EtlGlueJob${suffix}`, {
      name: `etl-parquet-to-json-${suffix}`,
      role: glueRole.roleArn,
      command: {
        name: 'glueetl',
        scriptLocation: `s3://${inputBucket.bucketName}/scripts/etl_script.py`,
        pythonVersion: '3',
      },
      defaultArguments: {
        '--job-language': 'python',
        '--job-bookmark-option': 'job-bookmark-disable',
        '--enable-metrics': 'true',
        '--enable-continuous-cloudwatch-log': 'true',
        '--INPUT_BUCKET': inputBucket.bucketName,
        '--OUTPUT_BUCKET': outputBucket.bucketName,
        '--JOBS_TABLE': jobsTable.tableName,
      },
      glueVersion: '4.0',
      maxRetries: 0,
      timeout: 60,
      workerType: 'G.1X',
      numberOfWorkers: 2,
    });

    // Lambda function for API
    const apiFunction = new lambda.Function(this, `EtlApiFunction${suffix}`, {
      functionName: `etl-api-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient, PutItemCommand, GetItemCommand, ScanCommand, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');
const { GlueClient, StartJobRunCommand, GetJobRunCommand } = require('@aws-sdk/client-glue');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({});
const dynamodb = new DynamoDBClient({});
const glue = new GlueClient({});

const INPUT_BUCKET = process.env.INPUT_BUCKET;
const OUTPUT_BUCKET = process.env.OUTPUT_BUCKET;
const JOBS_TABLE = process.env.JOBS_TABLE;
const GLUE_JOB_NAME = process.env.GLUE_JOB_NAME;

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers };
  }

  try {
    const path = event.path;
    const method = event.httpMethod;

    if (method === 'POST' && path === '/api/upload') {
      const body = JSON.parse(event.body);
      const fileName = body.fileName;
      const jobId = Date.now().toString();
      
      const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({
        Bucket: INPUT_BUCKET,
        Key: \`uploads/\${jobId}/\${fileName}\`,
        ContentType: 'application/octet-stream',
      }), { expiresIn: 3600 });

      await dynamodb.send(new PutItemCommand({
        TableName: JOBS_TABLE,
        Item: {
          jobId: { S: jobId },
          fileName: { S: fileName },
          status: { S: 'UPLOADED' },
          inputLocation: { S: \`s3://\${INPUT_BUCKET}/uploads/\${jobId}/\${fileName}\` },
          startTime: { S: new Date().toISOString() },
        },
      }));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ jobId, uploadUrl }),
      };
    }

    if (method === 'POST' && path === '/api/jobs') {
      const body = JSON.parse(event.body);
      const jobId = body.jobId;

      const jobRun = await glue.send(new StartJobRunCommand({
        JobName: GLUE_JOB_NAME,
        Arguments: {
          '--ETL_JOB_ID': jobId,
        },
      }));

      await dynamodb.send(new UpdateItemCommand({
        TableName: JOBS_TABLE,
        Key: { jobId: { S: jobId } },
        UpdateExpression: 'SET #status = :status, glueJobRunId = :runId',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: {
          ':status': { S: 'RUNNING' },
          ':runId': { S: jobRun.JobRunId },
        },
      }));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ jobRunId: jobRun.JobRunId }),
      };
    }

    if (method === 'GET' && path.startsWith('/api/jobs/')) {
      const jobId = path.split('/')[3];
      
      const result = await dynamodb.send(new GetItemCommand({
        TableName: JOBS_TABLE,
        Key: { jobId: { S: jobId } },
      }));

      if (!result.Item) {
        return { statusCode: 404, headers, body: JSON.stringify({ error: 'Job not found' }) };
      }

      const job = {
        jobId: result.Item.jobId.S,
        fileName: result.Item.fileName.S,
        status: result.Item.status.S,
        inputLocation: result.Item.inputLocation?.S,
        outputLocation: result.Item.outputLocation?.S,
        recordCount: result.Item.recordCount?.N,
        startTime: result.Item.startTime?.S,
        endTime: result.Item.endTime?.S,
        errorMessage: result.Item.errorMessage?.S,
      };

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(job),
      };
    }

    if (method === 'GET' && path === '/api/jobs') {
      const result = await dynamodb.send(new ScanCommand({
        TableName: JOBS_TABLE,
      }));

      const jobs = result.Items.map(item => ({
        jobId: item.jobId.S,
        fileName: item.fileName.S,
        status: item.status.S,
        startTime: item.startTime?.S,
        endTime: item.endTime?.S,
      }));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(jobs),
      };
    }

    if (method === 'GET' && path.startsWith('/api/results/')) {
      const jobId = path.split('/')[3];
      
      const result = await dynamodb.send(new GetItemCommand({
        TableName: JOBS_TABLE,
        Key: { jobId: { S: jobId } },
      }));

      if (!result.Item || !result.Item.outputLocation) {
        return { statusCode: 404, headers, body: JSON.stringify({ error: 'Results not found' }) };
      }

      const outputKey = result.Item.outputLocation.S.replace(\`s3://\${OUTPUT_BUCKET}/\`, '');
      
      const downloadUrl = await getSignedUrl(s3, new GetObjectCommand({
        Bucket: OUTPUT_BUCKET,
        Key: outputKey,
      }), { expiresIn: 3600 });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ downloadUrl }),
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found' }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
      `),
      environment: {
        INPUT_BUCKET: inputBucket.bucketName,
        OUTPUT_BUCKET: outputBucket.bucketName,
        JOBS_TABLE: jobsTable.tableName,
        GLUE_JOB_NAME: glueJob.name!,
      },
      timeout: cdk.Duration.seconds(30),
    });

    // Grant permissions to Lambda
    inputBucket.grantReadWrite(apiFunction);
    outputBucket.grantReadWrite(apiFunction);
    jobsTable.grantReadWriteData(apiFunction);
    
    apiFunction.addToRolePolicy(new iam.PolicyStatement({
      actions: ['glue:StartJobRun', 'glue:GetJobRun'],
      resources: [`arn:aws:glue:${this.region}:${this.account}:job/${glueJob.name}`],
    }));

    // API Gateway
    const api = new apigateway.RestApi(this, `EtlApi${suffix}`, {
      restApiName: `etl-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    const integration = new apigateway.LambdaIntegration(apiFunction);
    api.root.addProxy({
      defaultIntegration: integration,
    });

    // Outputs
    new cdk.CfnOutput(this, 'InputBucketName', {
      value: inputBucket.bucketName,
    });

    new cdk.CfnOutput(this, 'OutputBucketName', {
      value: outputBucket.bucketName,
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
    });

    new cdk.CfnOutput(this, 'JobsTableName', {
      value: jobsTable.tableName,
    });
  }
}
