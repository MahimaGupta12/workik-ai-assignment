// server/index.js

// This line loads the secret keys from your .env file
require('dotenv').config(); 

const express = require('express');
const cors = require('cors');

// Create the express app
const app = express();
const PORT = 3001; // We'll use port 3001 for the backend

// --- Middleware ---
// Enable CORS to allow your frontend to communicate with this server
app.use(cors()); 
// Allow the server to understand JSON data in request bodies
app.use(express.json()); 


// A simple test route to make sure the server is working
app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from the backend server!' });
});

const axios = require('axios');

// This endpoint will receive a repo name and fetch its files from GitHub
app.post('/api/github/repo-files', async (req, res) => {
  // Get the repoUrl from the request body, e.g., "facebook/react"
  const { repoUrl } = req.body; 
  const apiUrl = `https://api.github.com/repos/${repoUrl}/contents`;

  try {
    const response = await axios.get(apiUrl, {
      headers: {
        // Use your GitHub Personal Access Token for authentication
        Authorization: `token ${process.env.GITHUB_PAT}`,
      },
    });

    // Filter the response to get only files, not directories
    const files = response.data
      .filter(item => item.type === 'file')
      .map(file => ({ name: file.name, path: file.path }));

    res.json(files);
  } catch (error) {
    console.error('Error fetching repo files:', error.message);
    res.status(500).json({ message: 'Failed to fetch repository files.' });
  }
});
// Add this entire block before app.listen(...)

const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

// Helper function to fetch the text content of files from their URLs
const fetchFileContents = async (files) => {
    const promises = files.map(file => 
        axios.get(file.url).then(res => ({ ...file, content: res.data }))
    );
    return Promise.all(promises);
};

// Endpoint to generate test case SUMMARIES
app.post('/api/ai/generate-summaries', async (req, res) => {
  const { files } = req.body; // Expects an array of file objects

  try {
    const filesWithContent = await fetchFileContents(files);

    const codeToAnalyze = filesWithContent.map(f => `// FILE: ${f.name}\n\n${f.content}`).join('\n\n---\n\n');

    const prompt = `
        You are an expert Test Case Generator.
        Analyze the following code files and suggest a list of 5-7 distinct test case ideas.
        For each idea, provide a short, one-sentence summary.
        Do NOT generate code, only the summary ideas.
        Format your response as a JSON array of strings. Example: ["Test for valid user login.", "Test for handling of incorrect password."]

        Code to analyze:
        ${codeToAnalyze}
    `;

    const result = await model.generateContent(prompt);
    const responseText = await result.response.text();

    // Clean the response to ensure it is valid JSON
    const cleanedJsonString = responseText.replace(/```json\n|```/g, '').trim();
    res.json(JSON.parse(cleanedJsonString));

  } catch (error) {
    console.error('Error generating summaries:', error);
    res.status(500).json({ message: 'Failed to generate test case summaries.' });
  }
});
// Add this endpoint before app.listen(...)

// Endpoint to generate the actual test case CODE
app.post('/api/ai/generate-code', async (req, res) => {
    // We expect the original files and the selected summary
    const { files, summary } = req.body; 

    try {
        const filesWithContent = await fetchFileContents(files);
        const codeToAnalyze = filesWithContent.map(f => `// FILE: ${f.name}\n\n${f.content}`).join('\n\n---\n\n');

        const prompt = `
            You are an expert Test Case Generator for Javascript/Typescript projects using the Jest framework.
            Based on the following code files, generate a complete and runnable Jest test case file.
            The test case should specifically target this single scenario: "${summary}".
            Your response must be only the Javascript/Typescript code for the test file. Do not include any other text, explanations, or markdown formatting.

            Code to generate a test for:
            ${codeToAnalyze}
        `;

        const result = await model.generateContent(prompt);
        const responseText = await result.response.text();

        res.json({ testCaseCode: responseText });

    } catch (error) {
        console.error('Error generating code:', error);
        res.status(500).json({ message: 'Failed to generate test case code.' });
    }
});
// Add this before app.listen(...)

const { Octokit } = require('octokit');

// Endpoint to create a pull request on GitHub
app.post('/api/github/create-pr', async (req, res) => {
  const { owner, repo, title, code } = req.body;
  const branchName = `test-case/${Date.now()}`;
  // Define a path for the new test file, e.g., in a 'tests' folder
  const filePath = `tests/ai-generated-${Date.now()}.test.js`;

  // Initialize Octokit with your Personal Access Token
  const octokit = new Octokit({ auth: process.env.GITHUB_PAT });

  try {
    // Step 1: Get the latest commit of the main branch
    const { data: mainBranch } = await octokit.rest.repos.getBranch({
      owner,
      repo,
      branch: 'main', // or 'master', depending on the repo's default branch
    });
    const latestCommitSha = mainBranch.commit.sha;

    // Step 2: Create a new branch from that commit
    await octokit.rest.git.createRef({
      owner,
      repo,
      ref: `refs/heads/${branchName}`,
      sha: latestCommitSha,
    });

    // Step 3: Create the new test file in the new branch
    await octokit.rest.repos.createOrUpdateFileContents({
      owner,
      repo,
      path: filePath,
      message: `feat: Add AI-generated test case for "${title}"`,
      content: Buffer.from(code).toString('base64'), // Encode file content to base64
      branch: branchName,
    });

    // Step 4: Create the pull request
    const { data: pullRequest } = await octokit.rest.pulls.create({
      owner,
      repo,
      title: `AI Test Case: ${title}`,
      head: branchName, // The new branch
      base: 'main',     // The branch you want to merge into
      body: 'This PR was auto-generated by the Workik AI Test Case Generator.',
    });

    res.json({ message: 'Pull request created successfully!', url: pullRequest.html_url });
  } catch (error) {
    console.error('Error creating PR:', error);
    res.status(500).json({ message: 'Failed to create pull request.' });
  }
});
// Start the server and listen for requests on the specified port
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});