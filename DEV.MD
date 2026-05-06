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
   

##  How to Run the App Locally
You will need to open **two** terminal windows.

**Terminal 1 (Backend):**

    cd backend
    npm run dev


**Terminal 2 (Frontend):**

    cd client
    npm run dev

<<<<<<< HEAD
## Developer Setup.

1.Clone the repo using:

        git clone repoUrl

        cd repoName
        <!-- navigate to the project folder -->

2.Fetch from the origin using:

        git fetch origin

3.Navigate to own branch

        git checkout branchName

**Once you have started coding:**

1.Ensure to always pull from the main branch using:

        git pull origin main

2.The commit to GitHub as usual using:

        git add .
        git commit -m "brief explanation of what was changed"

        git push origin branchName

**Always ensure you are working on oyur own branch while writing the commands above.**

**After pushing to own branch:**

1.Open a PR on GitHub, again **THOU SHALT NOT TOUCH THE MAIN BRANCH**, so, the base should be selected as the 'dev' branch and compare is 'branchName'


-If you ever feel lost and do not know which branch you are on, simply run

        git status
<<<<<<< HEAD

-Then switch to own branch using:

        git switch branchName

=======
>>>>>>> e4ef18b (added dev instructions)
=======
>>>>>>> 703e2e722ea052611376a7d876da2d0752c2f03b

##  Branching & Merging Rules
As a team, we protect the `main` branch. You cannot push directly to `main`.

1. Ensure you are on the main branch and have the latest code: `git pull origin main`
2. Create a new branch for your specific task: `git checkout -b branchName`
3. Write your code and commit your changes.
4. Push your branch to GitHub: `git push origin branchName`
5. Open a Pull Request (PR) on GitHub and request a review from the Tech Lead.

##  Formatting (Prettier)
We use Prettier to format our code. Please install the **Prettier** extension in VS Code and set your editor to "Format on Save". Do not push messy code!