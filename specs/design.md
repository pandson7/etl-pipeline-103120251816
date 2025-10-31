# Technical Design Document

## Architecture Overview

The ETL pipeline system consists of a React frontend, Node.js backend API, AWS Glue for data processing, S3 for file storage, and DynamoDB for metadata management. The system processes taxi trip data from parquet format to JSON format with comprehensive job tracking.

## System Components

### Frontend (React)
- **Technology**: React with local development server
- **Purpose**: User interface for file uploads, job management, and result viewing
- **Key Features**:
  - File upload component with drag-and-drop support
  - Job status dashboard with real-time updates
  - Results viewer with JSON data preview
  - Error handling and user notifications

### Backend API (Node.js)
- **Technology**: Node.js with Express framework
- **Runtime**: Node.js 18.x
- **Purpose**: REST API for frontend communication and AWS service orchestration
- **Key Endpoints**:
  - `POST /api/upload` - Handle file uploads to S3
  - `POST /api/jobs` - Trigger ETL jobs
  - `GET /api/jobs/:id` - Get job status
  - `GET /api/results/:id` - Retrieve processing results

### ETL Processing (AWS Glue)
- **Technology**: AWS Glue with Python 3.9
- **Purpose**: Transform parquet files to JSON format
- **Key Functions**:
  - Read parquet files from S3
  - Convert records to JSON format
  - Write transformed data back to S3
  - Update job metadata in DynamoDB

### File Storage (Amazon S3)
- **Buckets**:
  - `etl-input-bucket` - Store uploaded parquet files
  - `etl-output-bucket` - Store transformed JSON files
- **Security**: Server-side encryption enabled
- **Lifecycle**: Automatic cleanup of old files after 30 days

### Metadata Storage (DynamoDB)
- **Table**: `etl-jobs`
- **Primary Key**: `jobId` (String)
- **Attributes**:
  - `fileName` - Original file name
  - `status` - Job status (PENDING, RUNNING, COMPLETED, FAILED)
  - `inputLocation` - S3 path to input file
  - `outputLocation` - S3 path to output file
  - `recordCount` - Number of records processed
  - `startTime` - Job start timestamp
  - `endTime` - Job completion timestamp
  - `errorMessage` - Error details if job failed

## Data Flow Sequence

```
1. User uploads parquet file via React frontend
2. Frontend sends file to Node.js API
3. API uploads file to S3 input bucket
4. API creates job record in DynamoDB
5. User triggers ETL job via frontend
6. API starts AWS Glue job
7. Glue job reads parquet from S3
8. Glue job transforms data to JSON
9. Glue job writes JSON to S3 output bucket
10. Glue job updates DynamoDB with results
11. Frontend polls API for job status
12. User views results and downloads JSON file
```

## AWS Glue Job Design

### Input Schema
The taxi trip data contains the following fields:
- `VendorID` (int64)
- `tpep_pickup_datetime` (datetime64)
- `tpep_dropoff_datetime` (datetime64)
- `passenger_count` (float64)
- `trip_distance` (float64)
- `RatecodeID` (float64)
- `store_and_fwd_flag` (object)
- `PULocationID` (int64)
- `DOLocationID` (int64)
- `payment_type` (int64)
- `fare_amount` (float64)
- `extra` (float64)
- `mta_tax` (float64)
- `tip_amount` (float64)
- `tolls_amount` (float64)
- `improvement_surcharge` (float64)
- `total_amount` (float64)
- `congestion_surcharge` (float64)
- `airport_fee` (float64)

### Transformation Logic
1. Read parquet file using Glue DynamicFrame
2. Convert DynamicFrame to DataFrame
3. Handle null values and data type conversions
4. Convert each row to JSON format
5. Write JSON records to S3 with partitioning by date

## Infrastructure as Code (CDK)

### CDK Stack Components
- **S3 Buckets**: Input and output buckets with appropriate policies
- **DynamoDB Table**: Job metadata table with on-demand billing
- **Glue Job**: ETL job definition with required IAM roles
- **Lambda Functions**: API backend functions
- **API Gateway**: REST API endpoints
- **IAM Roles**: Service roles with least privilege access

### Security Considerations
- S3 buckets with server-side encryption
- IAM roles with minimal required permissions
- API Gateway with CORS configuration
- DynamoDB with encryption at rest

## Error Handling Strategy

### Frontend Error Handling
- File validation before upload
- Network error handling with retry logic
- User-friendly error messages
- Loading states and progress indicators

### Backend Error Handling
- Input validation and sanitization
- AWS service error handling
- Structured error responses
- Comprehensive logging

### ETL Error Handling
- Data validation during processing
- Graceful handling of malformed records
- Detailed error logging to CloudWatch
- Job status updates in DynamoDB

## Performance Considerations

### Scalability
- Glue jobs can process large files efficiently
- DynamoDB on-demand scaling
- S3 handles high throughput automatically

### Optimization
- Parquet file partitioning for better performance
- JSON output partitioning by processing date
- Efficient data type handling in transformations

## Monitoring and Logging

### CloudWatch Integration
- Glue job execution logs
- API Gateway access logs
- Lambda function logs
- Custom metrics for job success/failure rates

### Operational Metrics
- Job processing time
- Data volume processed
- Error rates
- System availability

## Deployment Strategy

### Local Development
- React development server on port 3000
- Node.js API server on port 8000
- Local AWS CLI configuration required

### AWS Deployment
- CDK deployment to single AWS region
- Environment-specific configuration
- Automated resource provisioning
- No CI/CD pipeline (simple CDK deploy)
