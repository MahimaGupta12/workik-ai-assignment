// client/src/App.js

import React, { useState } from 'react';
import './App.css';

function App() {
  const [repoUrl, setRepoUrl] = useState('');
  const [files, setFiles] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [summaries, setSummaries] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');

  const handleFetchFiles = async () => {
    setIsLoading(true);
    setFiles([]);
    setSelectedFiles(new Set());
    setSummaries([]);
    setGeneratedCode('');
    setSelectedSummary('');
    try {
      const response = await fetch('http://localhost:3001/api/github/repo-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoUrl }),
      });
      if (!response.ok) throw new Error('Failed to fetch files from repository.');
      const data = await response.json();
      const filesWithUrls = data.map(file => ({ ...file, url: `https://raw.githubusercontent.com/${repoUrl}/main/${file.path}` }));
      setFiles(filesWithUrls);
    } catch (error) {
      console.error('Error fetching files:', error);
      alert('Failed to fetch repository files. Please check the repo URL and ensure it is public.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (path) => {
    const newSelectedFiles = new Set(selectedFiles);
    if (newSelectedFiles.has(path)) {
      newSelectedFiles.delete(path);
    } else {
      newSelectedFiles.add(path);
    }
    setSelectedFiles(newSelectedFiles);
  };

  const handleGenerateSummaries = async () => {
    if (selectedFiles.size === 0) {
      alert('Please select at least one file to generate test suggestions.');
      return;
    }
    setIsLoading(true);
    setSummaries([]);
    setGeneratedCode('');
    setSelectedSummary('');
    const filesToProcess = files.filter(file => selectedFiles.has(file.path));
    try {
      const response = await fetch('http://localhost:3001/api/ai/generate-summaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: filesToProcess }),
      });
      if (!response.ok) throw new Error('AI failed to generate summaries.');
      const data = await response.json();
      setSummaries(data);
    } catch (error) {
      console.error('Error generating summaries:', error);
      alert('Failed to generate summaries. See console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateCode = async () => {
    if (!selectedSummary) {
      alert('Please select a test case summary first.');
      return;
    }
    setIsLoading(true);
    setGeneratedCode('');
    const filesToProcess = files.filter(file => selectedFiles.has(file.path));
    try {
      const response = await fetch('http://localhost:3001/api/ai/generate-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: filesToProcess, summary: selectedSummary }),
      });
      if (!response.ok) throw new Error('AI failed to generate code.');
      const data = await response.json();
      setGeneratedCode(data.testCaseCode);
    } catch (error) {
      console.error('Error generating code:', error);
      alert('Failed to generate code. See console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePR = async () => {
    if (!generatedCode) {
      alert('Please generate the test code first.');
      return;
    }
    setIsLoading(true);
    const [owner, repo] = repoUrl.split('/');
    try {
      const response = await fetch('http://localhost:3001/api/github/create-pr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner,
          repo,
          title: selectedSummary,
          code: generatedCode
        }),
      });
      if (!response.ok) throw new Error('Failed to create pull request.');
      const data = await response.json();
      alert(`Successfully created PR! You can view it at: ${data.url}`);
      window.open(data.url, '_blank');
    } catch (error) {
      console.error('Error creating PR:', error);
      alert('Failed to create pull request. See console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Workik AI Test Case Generator 🚀</h1>
        <div className="input-container">
          <input
            type="text"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="Enter public GitHub repo URL (e.g., facebook/react)"
          />
          <button onClick={handleFetchFiles} disabled={isLoading}>
            {isLoading ? 'Fetching...' : 'Fetch Files'}
          </button>
        </div>
      </header>
      <main>
        <div className="file-list">
          <h2>Repository Files</h2>
          <ul>
            {files.map((file) => (
              <li key={file.path}>
                <input
                  type="checkbox"
                  checked={selectedFiles.has(file.path)}
                  onChange={() => handleFileSelect(file.path)}
                />
                {file.name}
              </li>
            ))}
          </ul>
          {files.length > 0 && (
            <button onClick={handleGenerateSummaries} disabled={isLoading || selectedFiles.size === 0}>
              {isLoading ? 'Thinking...' : 'Generate Test Suggestions'}
            </button>
          )}
        </div>

        {summaries.length > 0 && (
          <div className="summaries">
            <h2>Suggested Test Cases (Click to select)</h2>
            <ul>
              {summaries.map((summary, index) => (
                <li
                  key={index}
                  className={selectedSummary === summary ? 'selected' : ''}
                  onClick={() => setSelectedSummary(summary)}
                >
                  {summary}
                </li>
              ))}
            </ul>
            <button onClick={handleGenerateCode} disabled={isLoading || !selectedSummary}>
              {isLoading ? 'Generating Code...' : 'Generate Test Code'}
            </button>
          </div>
        )}
      </main>
      {generatedCode && (
        <div className="code-display">
          <h2>Generated Test Case Code</h2>
          <pre><code>{generatedCode}</code></pre>
          <button onClick={handleCreatePR} disabled={isLoading}>
            {isLoading ? 'Creating PR...' : 'Create Pull Request on GitHub'}
          </button>
        </div>
      )}
    </div>
  );
}

export default App;