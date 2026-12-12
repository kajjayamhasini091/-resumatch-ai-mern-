"""Verified 100% free learning resource catalog mapped to career gaps."""

VERIFIED_FREE_RESOURCES: dict[str, dict] = {
    "Python": {
        "why_needed": "Python is the primary language for backend APIs, automation, data processing, and AI/ML pipelines.",
        "beginner_explanation": "Start with variables, functions, lists/dictionaries, file handling, and clean modular scripts before jumping into frameworks.",
        "resources": [
            {
                "title": "Kaggle Learn — Python",
                "provider": "Kaggle",
                "url": "https://www.kaggle.com/learn/python",
                "is_free": True,
                "prerequisites": "None (Beginner friendly)",
                "last_verified": "2026-12-04",
            },
            {
                "title": "freeCodeCamp — Python for Everybody",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/python-for-everybody/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Write modular functions, list comprehensions, and exception-safe scripts.",
            "Manipulate JSON, CSV, and API responses cleanly.",
        ],
        "practical_exercise": "Write a CLI script that reads a CSV of student marks, calculates percentiles, and exports a JSON summary.",
        "mini_project": "Build an automated Job Keyword Extractor script in Python and push it with a clear README.",
        "evidence_to_add": "Built a Python CLI/API tool processing structured JSON/CSV data with unit tests.",
    },
    "SQL": {
        "why_needed": "Almost every software, data, and ML role asks SQL screening questions and expects project evidence with relational queries.",
        "beginner_explanation": "SQL lets you filter, join, group, and aggregate rows across linked database tables reliably.",
        "resources": [
            {
                "title": "Kaggle Learn — Intro to SQL",
                "provider": "Kaggle",
                "url": "https://www.kaggle.com/learn/intro-to-sql",
                "is_free": True,
                "prerequisites": "Basic computer literacy",
                "last_verified": "2026-12-04",
            },
            {
                "title": "freeCodeCamp — Relational Database Certification (PostgreSQL)",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/relational-database/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Write INNER/LEFT JOINs, GROUP BY aggregations, CTEs, and subqueries.",
            "Design normalized tables with primary and foreign keys.",
        ],
        "practical_exercise": "Write 10 SQL queries joining Students, Applications, and Companies tables to compute shortlist conversion rates.",
        "mini_project": "Build a Student Placement Analytics SQLite/PostgreSQL database with schema diagram and documented query insights.",
        "evidence_to_add": "Designed normalized PostgreSQL schema with multi-table JOINs and analytical queries.",
    },
    "NumPy": {
        "why_needed": "NumPy powers vectorized math and matrix computations underneath Pandas, scikit-learn, and PyTorch.",
        "beginner_explanation": "Think of NumPy arrays as super-fast typed grids of numbers that replace slow Python loops.",
        "resources": [
            {
                "title": "freeCodeCamp — Data Analysis with Python",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/data-analysis-with-python/",
                "is_free": True,
                "prerequisites": "Basic Python",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Perform broadcasting, slicing, reshaping, and vectorized statistical operations.",
        ],
        "practical_exercise": "Implement cosine similarity from scratch using only NumPy dot products and norms.",
        "mini_project": "Build a fast TF-IDF vector search module using NumPy.",
        "evidence_to_add": "Implemented vectorized similarity scoring with NumPy, achieving sub-10ms query matching.",
    },
    "Pandas": {
        "why_needed": "Pandas is the daily driver for cleaning messy datasets, handling missing values, and feature engineering.",
        "beginner_explanation": "Pandas gives you DataFrames (like programmable spreadsheets in Python) to filter, merge, and summarize data.",
        "resources": [
            {
                "title": "Kaggle Learn — Data Analysis & Pandas",
                "provider": "Kaggle",
                "url": "https://www.kaggle.com/learn",
                "is_free": True,
                "prerequisites": "Basic Python",
                "last_verified": "2026-12-04",
            },
            {
                "title": "freeCodeCamp — Data Analysis with Python",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/data-analysis-with-python/",
                "is_free": True,
                "prerequisites": "Basic Python",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Clean nulls, merge multi-source tables, create groupby summaries, and export clean datasets.",
        ],
        "practical_exercise": "Clean a public Kaggle dataset with missing values and outliers, producing 5 summary insights.",
        "mini_project": "Create an Exploratory Data Analysis (EDA) notebook on placement or salary trends.",
        "evidence_to_add": "Cleaned and analyzed 50k+ records using Pandas pipelines, reducing missing-value errors.",
    },
    "Machine Learning": {
        "why_needed": "Employers expect hands-on model training, proper train/test validation, and clear evaluation metrics—not just theory.",
        "beginner_explanation": "Train algorithms on past labeled examples so they learn patterns and predict outcomes on unseen data.",
        "resources": [
            {
                "title": "Kaggle Learn — Intro to Machine Learning",
                "provider": "Kaggle",
                "url": "https://www.kaggle.com/learn/intro-to-machine-learning",
                "is_free": True,
                "prerequisites": "Basic Python & Pandas",
                "last_verified": "2026-12-04",
            },
            {
                "title": "freeCodeCamp — Machine Learning with Python",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/machine-learning-with-python/",
                "is_free": True,
                "prerequisites": "Python fundamentals",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Split train/validation sets cleanly without data leakage.",
            "Compare baseline models using F1-score, ROC-AUC, or RMSE.",
        ],
        "practical_exercise": "Train a Random Forest and Logistic Regression classifier on a tabular dataset and compare F1-scores.",
        "mini_project": "Build an end-to-end Student Churn or Salary Prediction model with scikit-learn.",
        "evidence_to_add": "Trained and cross-validated scikit-learn classification pipeline reaching 88%+ F1-score.",
    },
    "Deep Learning": {
        "why_needed": "Essential for image, audio, and neural sequence roles; shows ability to go beyond classical tabular ML.",
        "beginner_explanation": "Deep Learning stacks neural layers that automatically learn hierarchical representations from images or text.",
        "resources": [
            {
                "title": "freeCodeCamp — Machine Learning with Python (Neural Nets)",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/machine-learning-with-python/",
                "is_free": True,
                "prerequisites": "Python & basic ML",
                "last_verified": "2026-12-04",
            },
            {
                "title": "Hugging Face Learn Hub",
                "provider": "Hugging Face",
                "url": "https://huggingface.co/learn",
                "is_free": True,
                "prerequisites": "Python & basic ML",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Build, train, and evaluate a CNN or LSTM/Transformer model and track validation loss.",
        ],
        "practical_exercise": "Train a small CNN image classifier or LSTM text classifier and plot train vs. validation loss.",
        "mini_project": "Build a Plant Disease or Sentiment CNN/LSTM classifier with saved model weights.",
        "evidence_to_add": "Built and evaluated a PyTorch/TensorFlow CNN/LSTM model with documented validation curves.",
    },
    "NLP & LLMs": {
        "why_needed": "Modern AI roles heavily emphasize embeddings, semantic search, text classification, and local/open LLM orchestration.",
        "beginner_explanation": "Convert text into numerical vectors (embeddings) so machines can match meaning, classify intents, and generate answers.",
        "resources": [
            {
                "title": "Hugging Face Learn — NLP & LLM Courses",
                "provider": "Hugging Face",
                "url": "https://huggingface.co/learn",
                "is_free": True,
                "prerequisites": "Python & basic Machine Learning",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Tokenize text, generate sentence embeddings, and build semantic search / RAG workflows.",
        ],
        "practical_exercise": "Use Hugging Face Transformers or TF-IDF embeddings to rank 10 resumes against a sample JD.",
        "mini_project": "Build a local Document Q&A or Semantic Job Matcher using open-source embeddings.",
        "evidence_to_add": "Engineered NLP semantic matching pipeline ranking candidate profiles against job requirements.",
    },
    "Model Deployment": {
        "why_needed": "Hiring managers value one live, deployed ML demo far more than ten unrun Jupyter notebooks.",
        "beginner_explanation": "Wrap your saved model inside a simple web API or interactive UI so anyone can test predictions in a browser.",
        "resources": [
            {
                "title": "Hugging Face Learn — Gradio & Spaces Deployment",
                "provider": "Hugging Face",
                "url": "https://huggingface.co/learn",
                "is_free": True,
                "prerequisites": "Python & one trained ML model",
                "last_verified": "2026-12-04",
            },
            {
                "title": "Microsoft Learn — Deploy AI & App Services",
                "provider": "Microsoft Learn",
                "url": "https://learn.microsoft.com/training/",
                "is_free": True,
                "prerequisites": "Python basics",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Package a model behind a FastAPI/Streamlit/Gradio interface with input validation and live demo link.",
        ],
        "practical_exercise": "Serialize a trained scikit-learn pipeline and expose a `/predict` FastAPI endpoint or Streamlit page.",
        "mini_project": "Deploy your best ML model on Streamlit Community Cloud or Hugging Face Spaces with screenshots in README.",
        "evidence_to_add": "Deployed interactive ML prediction app via Streamlit/FastAPI with live demo URL and README guide.",
    },
    "Git & GitHub": {
        "why_needed": "Recruiters and engineers inspect GitHub commits, branching hygiene, and README clarity to judge real engineering habits.",
        "beginner_explanation": "Git tracks every code change safely; GitHub showcases your repositories and documentation to employers.",
        "resources": [
            {
                "title": "Microsoft Learn — Introduction to Git & GitHub",
                "provider": "Microsoft Learn",
                "url": "https://learn.microsoft.com/training/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Use branches, pull requests, clean commit messages, and structured README files with screenshots.",
        ],
        "practical_exercise": "Add architecture diagram, setup steps, tech badges, and sample screenshots to your top 2 GitHub repos.",
        "mini_project": "Refactor your flagship project repo with clean commits, `.gitignore`, tests, and a recruiter-friendly README.",
        "evidence_to_add": "Maintained clean Git branching workflow and comprehensive GitHub README documentation across projects.",
    },
    "Cloud Fundamentals": {
        "why_needed": "Even fresher roles expect awareness of cloud storage, compute instances, serverless functions, and IAM permissions.",
        "beginner_explanation": "Cloud platforms rent on-demand servers, databases, and storage over the internet instead of running everything on one laptop.",
        "resources": [
            {
                "title": "AWS Skill Builder — Free Cloud Essentials",
                "provider": "AWS Skill Builder",
                "url": "https://skillbuilder.aws/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            },
            {
                "title": "Microsoft Learn — Azure Fundamentals Training",
                "provider": "Microsoft Learn",
                "url": "https://learn.microsoft.com/training/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Explain IAM, object storage (S3/Blob), compute (EC2/Containers), and managed databases.",
        ],
        "practical_exercise": "Diagram how a React + FastAPI + PostgreSQL app maps onto free-tier cloud services.",
        "mini_project": "Containerize a small API and write a cloud deployment architecture guide.",
        "evidence_to_add": "Completed free Cloud Fundamentals path covering IAM, compute, and managed relational storage.",
    },
    "React": {
        "why_needed": "React + TypeScript dominates modern frontend and full-stack placement interviews.",
        "beginner_explanation": "React lets you build reusable UI components whose view automatically updates when state changes.",
        "resources": [
            {
                "title": "freeCodeCamp — Responsive Web Design",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            },
            {
                "title": "freeCodeCamp — JavaScript Algorithms and Data Structures",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/",
                "is_free": True,
                "prerequisites": "HTML/CSS basics",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Build responsive multi-view React interfaces with clean state management and API integration.",
        ],
        "practical_exercise": "Build a filterable job application tracker table in React with local persistence.",
        "mini_project": "Create an interactive portfolio/dashboard consuming a live REST API.",
        "evidence_to_add": "Built responsive React + TypeScript interface consuming REST APIs with modular components.",
    },
    "JavaScript": {
        "why_needed": "Core requirement for every web and full-stack role; essential before React, TypeScript, or Node.js.",
        "beginner_explanation": "JavaScript adds dynamic logic, asynchronous API calls, and interactivity to web pages.",
        "resources": [
            {
                "title": "freeCodeCamp — JavaScript Algorithms and Data Structures",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/",
                "is_free": True,
                "prerequisites": "HTML/CSS basics",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Master async/await, array methods (`map`/`filter`/`reduce`), DOM events, and closures.",
        ],
        "practical_exercise": "Solve 15 array/string manipulation problems and build a fetch-based search bar.",
        "mini_project": "Build an interactive quiz or expense calculator with vanilla JS.",
        "evidence_to_add": "Implemented asynchronous REST client logic and algorithmic helpers in modern ES6+ JavaScript.",
    },
    "HTML/CSS": {
        "why_needed": "Clean layout, responsive Flexbox/Grid, and accessible UI styling differentiate polished full-stack developers.",
        "beginner_explanation": "HTML structures page content semantically while CSS controls colors, typography, spacing, and responsive layouts.",
        "resources": [
            {
                "title": "freeCodeCamp — Responsive Web Design",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
                "is_free": True,
                "prerequisites": "None",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Build mobile-first Flexbox and CSS Grid layouts with clean print and accessibility rules.",
        ],
        "practical_exercise": "Design a print-ready 1-page ATS resume layout using semantic HTML and CSS Grid.",
        "mini_project": "Publish a responsive developer portfolio website.",
        "evidence_to_add": "Crafted responsive, accessible CSS Grid/Flexbox layouts with print-to-PDF media styling.",
    },
    "Data Visualization": {
        "why_needed": "Analysts and ML engineers must communicate trends clearly to non-technical stakeholders.",
        "beginner_explanation": "Turn raw tables into bar charts, distributions, and dashboards that answer business questions at a glance.",
        "resources": [
            {
                "title": "Kaggle Learn — Data Visualization",
                "provider": "Kaggle",
                "url": "https://www.kaggle.com/learn",
                "is_free": True,
                "prerequisites": "Basic Pandas",
                "last_verified": "2026-12-04",
            },
            {
                "title": "freeCodeCamp — Data Analysis with Python",
                "provider": "freeCodeCamp",
                "url": "https://www.freecodecamp.org/learn/data-analysis-with-python/",
                "is_free": True,
                "prerequisites": "Python basics",
                "last_verified": "2026-12-04",
            },
        ],
        "expected_outcomes": [
            "Choose appropriate charts (line, bar, scatter, heatmap) and annotate key findings.",
        ],
        "practical_exercise": "Visualize monthly hiring trends and correlation matrices with Matplotlib/Seaborn.",
        "mini_project": "Publish an interactive KPI insights dashboard with documented takeaways.",
        "evidence_to_add": "Created interactive visualizations highlighting conversion drivers across business datasets.",
    },
    "REST APIs": {
        "why_needed": "Connecting frontends, databases, and ML models cleanly via REST endpoints is a staple interview topic.",
        "beginner_explanation": "REST APIs expose structured HTTP URLs (`GET`, `POST`, `PUT`, `DELETE`) returning JSON data.",
        "resources": [
            {
                "title": "Microsoft Learn — Build Web APIs",
                "provider": "Microsoft Learn",
                "url": "https://learn.microsoft.com/training/",
                "is_free": True,
                "prerequisites": "Python, Java, or JavaScript basics",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Design clean endpoints, HTTP status codes, schema validation, and JWT auth.",
        ],
        "practical_exercise": "Build CRUD endpoints for a Task Tracker with Pydantic/schema validation.",
        "mini_project": "Create a documented FastAPI/Spring Boot backend with OpenAPI Swagger docs.",
        "evidence_to_add": "Designed and documented RESTful APIs with schema validation, JWT authentication, and error handling.",
    },
    "Docker": {
        "why_needed": "Containers eliminate 'works on my machine' issues and stand out on fresher/intern resumes.",
        "beginner_explanation": "Docker packages your code, runtime, and libraries into a portable container image.",
        "resources": [
            {
                "title": "Microsoft Learn — Introduction to Docker Containers",
                "provider": "Microsoft Learn",
                "url": "https://learn.microsoft.com/training/",
                "is_free": True,
                "prerequisites": "Basic command line",
                "last_verified": "2026-12-04",
            }
        ],
        "expected_outcomes": [
            "Write a clean `Dockerfile` and multi-service `docker-compose.yml`.",
        ],
        "practical_exercise": "Containerize a Python FastAPI backend + PostgreSQL database locally.",
        "mini_project": "Add reproducible Docker setup to your main portfolio project.",
        "evidence_to_add": "Containerized full-stack application using Docker and Compose for reproducible deployment.",
    },
}

DEFAULT_RESOURCE_TEMPLATE = {
    "why_needed": "This skill frequently appears in target job descriptions and strengthens technical credibility.",
    "beginner_explanation": "Learn the core concepts through hands-on documentation and build one small, measurable project to prove proficiency.",
    "resources": [
        {
            "title": "Microsoft Learn — Free Role-Based Paths",
            "provider": "Microsoft Learn",
            "url": "https://learn.microsoft.com/training/",
            "is_free": True,
            "prerequisites": "Basic programming familiarity",
            "last_verified": "2026-12-04",
        },
        {
            "title": "freeCodeCamp — Open Curriculum",
            "provider": "freeCodeCamp",
            "url": "https://www.freecodecamp.org/learn/",
            "is_free": True,
            "prerequisites": "None",
            "last_verified": "2026-12-04",
        },
    ],
    "expected_outcomes": [
        "Understand foundational patterns and debug common errors independently.",
        "Demonstrate usage inside a documented project.",
    ],
    "practical_exercise": "Complete an introductory hands-on exercise and document your learnings in a short note.",
    "mini_project": "Add a working feature using this skill to an existing GitHub project.",
    "evidence_to_add": "Applied skill in a practical project with documented architecture and outcomes.",
}


def get_resource_for_skill(skill_name: str) -> dict:
    if skill_name in VERIFIED_FREE_RESOURCES:
        return VERIFIED_FREE_RESOURCES[skill_name]
    return DEFAULT_RESOURCE_TEMPLATE
