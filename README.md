# ETL Pipeline Project

## Overview

This project implements an ETL pipeline system that processes taxi trip data from parquet format files, transforms them to JSON format, and stores the results with metadata in DynamoDB. The system includes a React web interface for file uploads, job management, and result viewing.

## Architecture

- **Frontend**: React application for user interface
- **Backend**: Node.js API with Express framework
- **ETL Processing**: AWS Glue jobs for data transformation
- **Storage**: Amazon S3 for file storage, DynamoDB for metadata
- **Infrastructure**: AWS CDK for infrastructure as code

## Sample Data

The project processes NYC taxi trip data with the following schema:
- Trip details (pickup/dropoff times, locations, distances)
- Passenger and fare information
- Payment and surcharge data
- 1.3M+ records in sample dataset

## Project Structure

```
etl-pipeline-103120251816/
├── specs/                  # Project specifications
│   ├── requirements.md     # Functional requirements
│   ├── design.md          # Technical architecture
│   └── tasks.md           # Implementation plan
├── src/                   # Backend source code
├── frontend/              # React frontend application
├── cdk-app/              # AWS CDK infrastructure code
├── tests/                # Test files
├── pricing/              # Cost analysis
├── generated-diagrams/   # Architecture diagrams
└── qr-code/             # QR codes for quick access
```

## Getting Started

1. Review the specifications in the `specs/` directory
2. Follow the implementation plan in `specs/tasks.md`
3. Deploy infrastructure using CDK
4. Test with sample data from `~/ea_sample_docs/etl_docs/`

## Key Features

- Web-based file upload with validation
- Real-time ETL job monitoring
- Parquet to JSON data transformation
- Comprehensive error handling
- Results viewing and download
- Metadata tracking and storage

## Requirements

- AWS CLI configured with appropriate permissions
- Node.js 18.x or later
- AWS CDK CLI
- React development environment
