# Workik AI - Test Case Generator 🚀

This is a full-stack web application built for the Workik AI internship assignment. It integrates with the GitHub API and uses Google's Gemini AI to automatically generate test case summaries, code, and pull requests for any public repository.

![App Screenshot](./demo-screenshot.png)
*(**Note:** To add your own screenshot, take a picture of your running application, name it `demo-screenshot.png`, and place it in the root of your project folder.)*

---

## ✨ Features

* **GitHub Integration:** Fetches and displays a list of files from any public GitHub repository.
* **AI-Powered Summaries:** Users can select multiple files, and the AI will generate a list of relevant test case suggestions.
* **Code Generation:** After selecting a summary, the AI generates a complete, runnable test case file.
* **Automated Pull Requests (Bonus):** Creates a pull request on GitHub with the newly generated test file, demonstrating a complete CI/CD workflow.

---

## 🛠️ Tech Stack

* **Frontend:** React
* **Backend:** Node.js, Express
* **APIs & Libraries:**
    * GitHub REST API (via Octokit)
    * Google Gemini AI API
    * Axios for simple HTTP requests
    * CORS for handling cross-origin requests

---

## 🚀 Setup and Installation

To run this project locally, please follow these steps:

### **Prerequisites**

* Node.js (v18 or later)
* npm (comes with Node.js)
* Git

### **Installation**

**1. Clone the Repository:**
Replace `your-username` and `your-repo-name` with your actual GitHub details.
```bash
git clone [https://github.com/your-username/your-repo-name.git](https://github.com/your-username/your-repo-name.git)
cd your-repo-name
```

**2. Set up the Backend:**
* Navigate to the server directory:
    ```bash
    cd server
    ```
* Create a `.env` file for your secret keys:
    ```bash
    touch .env
    ```
* Add your API keys to the `.env` file:
    ```
    GITHUB_PAT=your_github_personal_access_token_here
    GEMINI_API_KEY=your_gemini_api_key_here
    ```
* Install the necessary dependencies:
    ```bash
    npm install
    ```
* Start the backend server (it will run on `http://localhost:3001`):
    ```bash
    node index.js
    ```

**3. Set up the Frontend:**
* Open a **new terminal window**.
* Navigate to the client directory from the project root:
    ```bash
    cd client
    ```
* Install the necessary dependencies:
    ```bash
    npm install
    ```
* Start the React development server (it will open `http://localhost:3000` in your browser):
    ```bash
    npm start
    ```

You should now have the application running locally and connected to the backend.