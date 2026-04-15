#  Developer Instructions

Welcome to the Dev Team! Before you write any code, please read this guide.

## First-Time Setup (Do this once!)
Because we do not commit our `node_modules` to GitHub, you need to install the dependencies for both the backend and frontend environments.

1. **Clone the repo:**
   
        git clone <YOUR-GITHUB-REPO-LINK-HERE>
        cd octalFoundry
   
2. **Install Backend Dependencies:**
   
        cd backend
        npm install
   
3. **Install Frontend Dependencies:**
   
        cd frontend
        npm install
   

## 🚀 How to Run the App Locally
You will need to open **two** terminal windows.

**Terminal 1 (Backend):**

    cd backend
    npm run dev


**Terminal 2 (Frontend):**

    cd client
    npm run dev


##  Branching & Merging Rules
As a team, we protect the `main` branch. You cannot push directly to `main`.

1. Ensure you are on the main branch and have the latest code: `git pull origin main`
2. Create a new branch for your specific task: `git checkout -b branchName`
3. Write your code and commit your changes.
4. Push your branch to GitHub: `git push origin branchName`
5. Open a Pull Request (PR) on GitHub and request a review from the Tech Lead.

##  Formatting (Prettier)
We use Prettier to format our code. Please install the **Prettier** extension in VS Code and set your editor to "Format on Save". Do not push messy code!