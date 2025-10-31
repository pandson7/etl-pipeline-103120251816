# ETL Pipeline Architecture Diagrams

This directory contains AWS architecture diagrams generated based on the technical design specifications in `specs/design.md`.

## Generated Diagrams

### 1. ETL Pipeline Architecture (`etl-pipeline-architecture.png`)
**Purpose**: High-level system architecture overview
**Components**:
- User interface (React frontend on port 3000)
- Backend API (Node.js on port 8000)
- AWS services: S3 buckets, Glue ETL job, DynamoDB, CloudWatch
- Data flow connections between all components

### 2. ETL Pipeline Data Flow (`etl-pipeline-dataflow.png`)
**Purpose**: Detailed step-by-step data processing workflow
**Process Flow**:
1. File Upload Process: User → React UI → Upload API → S3 Input Bucket
2. Job Management: React UI → Job API → DynamoDB metadata storage
3. ETL Processing: Glue job processes parquet files to JSON format
4. Results & Monitoring: Status/Results APIs, CloudWatch logging

### 3. AWS Infrastructure Components (`aws-infrastructure-components.png`)
**Purpose**: Complete AWS infrastructure layout with CDK deployment
**Infrastructure Elements**:
- Local development environment (React dev server, Node.js server)
- AWS API Gateway for REST endpoints
- Lambda functions for API backend
- Glue ETL job with Python 3.9 runtime
- S3 buckets for input/output storage
- DynamoDB for job metadata
- IAM roles and KMS encryption
- CloudWatch for monitoring and logging
- CDK for Infrastructure as Code deployment

### 4. Security & Monitoring Architecture (`security-monitoring-architecture.png`)
**Purpose**: Security controls and observability implementation
**Security Features**:
- API Gateway with CORS configuration
- Optional WAF protection
- IAM roles with least privilege policies
- KMS encryption for data at rest
- SSL/TLS for data in transit
- Server-side encryption for S3 and DynamoDB
**Monitoring Features**:
- CloudWatch Logs for API and Glue job logs
- API Gateway access logs
- CloudWatch Metrics and Alarms for performance monitoring
- Error rate and performance alerting

## Technical Design Alignment

These diagrams accurately represent the technical specifications from `design.md`:

- **Frontend**: React application with drag-and-drop file upload, job dashboard, and results viewer
- **Backend**: Node.js Express API with endpoints for upload, job management, and results
- **ETL Processing**: AWS Glue job converting parquet files to JSON format
- **Storage**: S3 buckets for input/output with 30-day lifecycle policy
- **Database**: DynamoDB table storing job metadata with comprehensive attributes
- **Security**: Server-side encryption, IAM roles, least privilege access
- **Monitoring**: CloudWatch integration for logs, metrics, and operational visibility
- **Deployment**: CDK-based Infrastructure as Code for automated provisioning

## File Locations

All diagrams are stored in PNG format in this directory:
- `/home/pandson/echo-architect-artifacts/etl-pipeline-103120251816/generated-diagrams/`

## Usage

These diagrams can be used for:
- Architecture reviews and documentation
- Development team onboarding
- Stakeholder presentations
- Security and compliance reviews
- Operational runbook documentation
