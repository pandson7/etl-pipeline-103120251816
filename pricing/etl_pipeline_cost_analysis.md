# ETL Pipeline Solution Cost Analysis Estimate Report

## Service Overview

ETL Pipeline Solution is a fully managed, serverless service that allows you to This project uses multiple AWS services.. This service follows a pay-as-you-go pricing model, making it cost-effective for various workloads.

## Pricing Model

This cost analysis estimate is based on the following pricing model:
- **ON DEMAND** pricing (pay-as-you-go) unless otherwise specified
- Standard service configurations without reserved capacity or savings plans
- No caching or optimization techniques applied

## Assumptions

- Standard ON DEMAND pricing model for all services
- US East (N. Virginia) region pricing
- Taxi trip data processing with parquet to JSON transformation
- Average file size of 100MB per upload
- Processing 10-50 files per month depending on usage scenario
- API requests for job management and status checking
- CloudWatch logging for monitoring and debugging
- No reserved instances or savings plans applied

## Limitations and Exclusions

- Data transfer costs between regions
- Development and testing costs
- Frontend hosting costs (React app)
- CDK deployment costs
- Network bandwidth costs within same region
- IAM service costs (free)
- Free tier benefits beyond first 12 months

## Cost Breakdown

### Unit Pricing Details

| Service | Resource Type | Unit | Price | Free Tier |
|---------|--------------|------|-------|------------|
| AWS Glue ETL Jobs | Standard Dpu | DPU-Hour | $0.44 | No free tier for AWS Glue |
| AWS Glue ETL Jobs | Memory Optimized Dpu | DPU-Hour | $0.52 | No free tier for AWS Glue |
| Amazon S3 Storage | Standard Storage | GB-month (first 50TB) | $0.023 | First 5GB free for 12 months |
| DynamoDB Job Metadata | Read Requests | million read request read requests | $0.125 | 25GB storage and 25 RCU/WCU free for 12 months |
| DynamoDB Job Metadata | Write Requests | million write request write requests | $0.625 | 25GB storage and 25 RCU/WCU free for 12 months |
| DynamoDB Job Metadata | Storage | GB-month (beyond free tier) | $0.25 | 25GB storage and 25 RCU/WCU free for 12 months |
| AWS Lambda API Backend | Requests | 1,000,000 requests | $0.20 | 1M requests and 400,000 GB-seconds free per month |
| AWS Lambda API Backend | Compute | GB-second | $0.0000166667 | 1M requests and 400,000 GB-seconds free per month |
| API Gateway REST API | Rest Api Requests | million requests (first 333M) | $3.50 | No free tier for API Gateway |
| CloudWatch Logs & Monitoring | Log Ingestion | GB | $0.50 | 5GB log ingestion and storage free per month |
| CloudWatch Logs & Monitoring | Log Storage | GB-month | $0.03 | 5GB log ingestion and storage free per month |

### Cost Calculation

| Service | Usage | Calculation | Monthly Cost |
|---------|-------|-------------|-------------|
| AWS Glue ETL Jobs | Processing parquet files to JSON format with standard DPU configuration (Low: 10 DPU-hours (10 jobs × 1 hour each), Medium: 30 DPU-hours (30 jobs × 1 hour each), High: 50 DPU-hours (50 jobs × 1 hour each)) | Low: $0.44 × 10 DPU-hours = $4.40 | Medium: $0.44 × 30 DPU-hours = $13.20 | High: $0.44 × 50 DPU-hours = $22.00 | N/A |
| Amazon S3 Storage | Input and output file storage with lifecycle management (Low: 100GB storage (10 files × 10GB average), Medium: 300GB storage (30 files × 10GB average), High: 500GB storage (50 files × 10GB average)) | Low: $0.023 × 100GB = $2.30 | Medium: $0.023 × 300GB = $6.90 | High: $0.023 × 500GB = $11.50 | N/A |
| DynamoDB Job Metadata | Job tracking and metadata storage with on-demand billing (Low: 200 read requests, 100 write requests, 1GB storage, Medium: 600 read requests, 300 write requests, 1GB storage, High: 1000 read requests, 500 write requests, 1GB storage) | Low: ($0.125 × 0.0002M reads) + ($0.625 × 0.0001M writes) + ($0.25 × 0GB beyond free) = $0.13 | Medium: $0.38 | High: $0.63 | N/A |
| AWS Lambda API Backend | REST API functions for file upload, job management, and status checking (Low: 1,000 requests, 512MB memory, 2s average duration, Medium: 3,000 requests, 512MB memory, 2s average duration, High: 5,000 requests, 512MB memory, 2s average duration) | Low: ($0.20 × 0.001M requests) + ($0.0000166667 × 1,000 GB-seconds) = $0.20 | Medium: $0.60 | High: $1.00 | N/A |
| API Gateway REST API | REST API endpoints for frontend communication (Low: 100,000 API requests, Medium: 300,000 API requests, High: 500,000 API requests) | Low: $3.50 × 0.1M requests = $0.35 | Medium: $3.50 × 0.3M requests = $1.05 | High: $3.50 × 0.5M requests = $1.75 | N/A |
| CloudWatch Logs & Monitoring | Application logs, Glue job logs, and Lambda function logs (Low: 3GB log ingestion, 10GB log storage, Medium: 9GB log ingestion, 30GB log storage, High: 15GB log ingestion, 50GB log storage) | Low: ($0.50 × 3GB ingestion) + ($0.03 × 10GB storage) = $1.50 | Medium: $4.50 | High: $7.50 | N/A |

### Free Tier

Free tier information by service:
- **AWS Glue ETL Jobs**: No free tier for AWS Glue
- **Amazon S3 Storage**: First 5GB free for 12 months
- **DynamoDB Job Metadata**: 25GB storage and 25 RCU/WCU free for 12 months
- **AWS Lambda API Backend**: 1M requests and 400,000 GB-seconds free per month
- **API Gateway REST API**: No free tier for API Gateway
- **CloudWatch Logs & Monitoring**: 5GB log ingestion and storage free per month

## Cost Scaling with Usage

The following table illustrates how cost estimates scale with different usage levels:

| Service | Low Usage | Medium Usage | High Usage |
|---------|-----------|--------------|------------|
| AWS Glue ETL Jobs | Varies | Varies | Varies |
| Amazon S3 Storage | Varies | Varies | Varies |
| DynamoDB Job Metadata | Varies | Varies | Varies |
| AWS Lambda API Backend | Varies | Varies | Varies |
| API Gateway REST API | Varies | Varies | Varies |
| CloudWatch Logs & Monitoring | Varies | Varies | Varies |

### Key Cost Factors

- **AWS Glue ETL Jobs**: Processing parquet files to JSON format with standard DPU configuration
- **Amazon S3 Storage**: Input and output file storage with lifecycle management
- **DynamoDB Job Metadata**: Job tracking and metadata storage with on-demand billing
- **AWS Lambda API Backend**: REST API functions for file upload, job management, and status checking
- **API Gateway REST API**: REST API endpoints for frontend communication
- **CloudWatch Logs & Monitoring**: Application logs, Glue job logs, and Lambda function logs

## Projected Costs Over Time

The following projections show estimated monthly costs over a 12-month period based on different growth patterns:

Insufficient data to generate cost projections. See Custom Analysis Data section for available cost information.

## Detailed Cost Analysis

### Pricing Model

ON DEMAND


### Exclusions

- Data transfer costs between regions
- Development and testing costs
- Frontend hosting costs (React app)
- CDK deployment costs
- Network bandwidth costs within same region
- IAM service costs (free)
- Free tier benefits beyond first 12 months

### Recommendations

#### Immediate Actions

- Implement S3 lifecycle policies to transition old files to cheaper storage classes after 30 days
- Use S3 Intelligent Tiering for automatic cost optimization based on access patterns
- Configure DynamoDB auto-scaling to optimize read/write capacity costs
- Implement CloudWatch log retention policies to reduce long-term storage costs
- Consider using AWS Glue job bookmarks to avoid reprocessing data
#### Best Practices

- Monitor Glue job performance and optimize DPU allocation based on actual processing needs
- Use CloudWatch dashboards to track costs and set up billing alerts
- Implement error handling to prevent failed jobs from consuming unnecessary resources
- Consider using AWS Cost Explorer to analyze spending patterns
- Evaluate Reserved Instances for predictable workloads after establishing usage patterns



## Cost Optimization Recommendations

### Immediate Actions

- Implement S3 lifecycle policies to transition old files to cheaper storage classes after 30 days
- Use S3 Intelligent Tiering for automatic cost optimization based on access patterns
- Configure DynamoDB auto-scaling to optimize read/write capacity costs

### Best Practices

- Monitor Glue job performance and optimize DPU allocation based on actual processing needs
- Use CloudWatch dashboards to track costs and set up billing alerts
- Implement error handling to prevent failed jobs from consuming unnecessary resources

## Conclusion

By following the recommendations in this report, you can optimize your ETL Pipeline Solution costs while maintaining performance and reliability. Regular monitoring and adjustment of your usage patterns will help ensure cost efficiency as your workload evolves.
