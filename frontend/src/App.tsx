import React, { useState, useEffect } from 'react';
import './App.css';

interface Job {
  jobId: string;
  fileName: string;
  status: string;
  startTime?: string;
  endTime?: string;
  recordCount?: number;
  errorMessage?: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://your-api-gateway-url.execute-api.region.amazonaws.com/prod';

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/jobs`);
      if (response.ok) {
        const jobsData = await response.json();
        setJobs(jobsData);
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.name.endsWith('.parquet')) {
        setSelectedFile(file);
        setMessage('');
      } else {
        setMessage('Please select a .parquet file');
        setSelectedFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setMessage('');

    try {
      // Get upload URL
      const uploadResponse = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: selectedFile.name }),
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to get upload URL');
      }

      const { jobId, uploadUrl } = await uploadResponse.json();

      // Upload file to S3
      const fileUploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: selectedFile,
        headers: { 'Content-Type': 'application/octet-stream' },
      });

      if (!fileUploadResponse.ok) {
        throw new Error('Failed to upload file');
      }

      setMessage(`File uploaded successfully! Job ID: ${jobId}`);
      setSelectedFile(null);
      fetchJobs();
    } catch (error) {
      setMessage(`Upload failed: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleStartJob = async (jobId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId }),
      });

      if (response.ok) {
        setMessage(`ETL job started for ${jobId}`);
        fetchJobs();
      } else {
        setMessage('Failed to start ETL job');
      }
    } catch (error) {
      setMessage(`Error starting job: ${error}`);
    }
  };

  const handleDownloadResults = async (jobId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/results/${jobId}`);
      if (response.ok) {
        const { downloadUrl } = await response.json();
        window.open(downloadUrl, '_blank');
      } else {
        setMessage('Results not available yet');
      }
    } catch (error) {
      setMessage(`Error downloading results: ${error}`);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>ETL Pipeline Dashboard</h1>
        
        <div className="upload-section">
          <h2>Upload Parquet File</h2>
          <input
            type="file"
            accept=".parquet"
            onChange={handleFileSelect}
            disabled={loading}
          />
          {selectedFile && (
            <div>
              <p>Selected: {selectedFile.name}</p>
              <button onClick={handleUpload} disabled={loading}>
                {loading ? 'Uploading...' : 'Upload File'}
              </button>
            </div>
          )}
          {message && <p className="message">{message}</p>}
        </div>

        <div className="jobs-section">
          <h2>ETL Jobs</h2>
          {jobs.length === 0 ? (
            <p>No jobs found</p>
          ) : (
            <div className="jobs-grid">
              {jobs.map((job) => (
                <div key={job.jobId} className="job-card">
                  <h3>{job.fileName}</h3>
                  <p><strong>Job ID:</strong> {job.jobId}</p>
                  <p><strong>Status:</strong> <span className={`status ${job.status.toLowerCase()}`}>{job.status}</span></p>
                  {job.startTime && <p><strong>Started:</strong> {new Date(job.startTime).toLocaleString()}</p>}
                  {job.endTime && <p><strong>Ended:</strong> {new Date(job.endTime).toLocaleString()}</p>}
                  {job.recordCount && <p><strong>Records:</strong> {job.recordCount}</p>}
                  {job.errorMessage && <p className="error"><strong>Error:</strong> {job.errorMessage}</p>}
                  
                  <div className="job-actions">
                    {job.status === 'UPLOADED' && (
                      <button onClick={() => handleStartJob(job.jobId)}>
                        Start ETL Job
                      </button>
                    )}
                    {job.status === 'COMPLETED' && (
                      <button onClick={() => handleDownloadResults(job.jobId)}>
                        Download Results
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </header>
    </div>
  );
}

export default App;
