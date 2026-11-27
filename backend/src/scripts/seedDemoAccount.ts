import "dotenv/config";
import { eq, and } from "drizzle-orm";
import { db } from "../db/client.js";
import {
    users,
    roadmap,
    milestones,
    problemAttempts,
    submissions,
    diagnoses,
    studentMisconceptions,
    conceptProbes,
    industryRecommendationCache,
    units,
} from "../db/schema/index.js";

const DEMO_EMAIL = "mureithir89@gmail.com";

async function seedDemoAccount() {
    const [demoUser] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL));
    if (!demoUser) {
        console.error(`Demo user ${DEMO_EMAIL} not found in users table.`);
        process.exit(1);
    }

    const userId = demoUser.id;
    console.log(`Seeding demo data for ${DEMO_EMAIL} (${userId})...`);

    // 1. Academic Roadmap: "Probability & Statistics" with 4 milestones
    await db
        .update(roadmap)
        .set({ status: "archived" })
        .where(and(eq(roadmap.userId, userId), eq(roadmap.type, "academic"), eq(roadmap.status, "active")));

    const [academicRoadmap] = await db
        .insert(roadmap)
        .values({
            userId,
            type: "academic",
            status: "active",
            topic: "Probability & Statistics",
            stepCount: 4,
        })
        .returning();

    const academicMilestones = await db
        .insert(milestones)
        .values([
            {
                roadmapId: academicRoadmap.id,
                order: 1,
                progress: "inProgress",
                title: "Axioms of Probability & Independence",
                description: "Distinguish mutually exclusive events from independent events and apply addition/multiplication rules.",
            },
            {
                roadmapId: academicRoadmap.id,
                order: 2,
                progress: "notStarted",
                title: "Conditional Probability & Bayes' Theorem",
                description: "Compute posterior probabilities using Bayes' Theorem and total probability.",
            },
            {
                roadmapId: academicRoadmap.id,
                order: 3,
                progress: "notStarted",
                title: "Discrete & Continuous Random Variables",
                description: "Analyze expectation, variance, Binomial, Poisson, and Normal distributions.",
            },
            {
                roadmapId: academicRoadmap.id,
                order: 4,
                progress: "notStarted",
                title: "Hypothesis Testing & Statistical Inference",
                description: "Design A/B tests, compute p-values, and interpret confidence intervals.",
            },
        ])
        .returning();

    const activeMilestone = academicMilestones[0];

    // 2. Historical Work & Diagnosis
    const [attempt] = await db
        .insert(problemAttempts)
        .values({
            userId,
            milestoneId: activeMilestone.id,
            problemStatement: "Determine whether events A and B are independent given P(A ∩ B) = 0.",
            expectedAnswer: "No, mutually exclusive events with nonzero probability cannot be independent.",
            sourceImagePath: "workedExample1.jpeg",
            status: "resolved",
        })
        .returning();

    const [submission] = await db
        .insert(submissions)
        .values({
            problemAttemptId: attempt.id,
            attemptNumber: 1,
            submissionType: "math",
            content: "Step 1: P(A ∩ B) = 0\nStep 2: Therefore A and B are independent.",
            route: "needs_diagnosis",
            sourceImagePath: "workedExample1.jpeg",
        })
        .returning();

    await db.insert(diagnoses).values({
        problemAttemptId: attempt.id,
        submissionId: submission.id,
        misconception: "Confused mutually exclusive events with independent events",
        confidence: "high",
        evidence: "Student concluded that P(A ∩ B) = 0 implies A and B are independent rather than mutually exclusive.",
    });

    // 3. Persistent Weaknesses (student_misconceptions)
    await db
        .insert(studentMisconceptions)
        .values([
            {
                userId,
                milestoneId: activeMilestone.id,
                misconception: "Confused mutually exclusive events with independent events",
                frequency: 2,
                status: "active",
            },
            {
                userId,
                milestoneId: academicMilestones[1].id,
                misconception: "Misapplied Bayes' Theorem in conditional probability",
                frequency: 1,
                status: "active",
            },
        ])
        .onConflictDoNothing();

    // 4. Daily Probe for today
    await db.insert(conceptProbes).values({
        userId,
        milestoneId: activeMilestone.id,
        question: "If two events A and B have P(A) = 0.4, P(B) = 0.5, and P(A ∩ B) = 0, are they independent or mutually exclusive?",
        misconception: "Confused mutually exclusive events with independent events",
    });

    // 5. Holiday Data: Industry Roadmap ("Data Scientist")
    await db
        .update(roadmap)
        .set({ status: "archived" })
        .where(and(eq(roadmap.userId, userId), eq(roadmap.type, "industry"), eq(roadmap.status, "active")));

    const [industryRoadmap] = await db
        .insert(roadmap)
        .values({
            userId,
            type: "industry",
            status: "active",
            topic: "Data Scientist",
            stepCount: 4,
        })
        .returning();

    await db.insert(milestones).values([
        {
            roadmapId: industryRoadmap.id,
            order: 1,
            progress: "inProgress",
            title: "Statistical Foundations & A/B Testing",
            description: "Apply probability distributions, hypothesis testing, and Bayesian inference to product experiments.",
            category: "Statistics & Experimentation",
            tools: ["Python", "SciPy", "Statsmodels"],
            projectIdea: "Build a probability-based A/B testing framework",
        },
        {
            roadmapId: industryRoadmap.id,
            order: 2,
            progress: "notStarted",
            title: "Data Wrangling & Exploratory Analysis",
            description: "Clean, aggregate, and visualize large tabular datasets to uncover statistical patterns.",
            category: "Data Engineering",
            tools: ["Python", "Pandas", "NumPy"],
            projectIdea: "Analyze user retention cohorts with confidence intervals",
        },
        {
            roadmapId: industryRoadmap.id,
            order: 3,
            progress: "notStarted",
            title: "Probabilistic Machine Learning",
            description: "Train Naive Bayes, Logistic Regression, and ensemble classifiers with calibrated probabilities.",
            category: "Machine Learning",
            tools: ["Scikit-Learn", "XGBoost", "Python"],
            projectIdea: "Build a calibrated churn prediction pipeline",
        },
        {
            roadmapId: industryRoadmap.id,
            order: 4,
            progress: "notStarted",
            title: "Model Evaluation & Production Monitoring",
            description: "Track data drift, precision-recall tradeoffs, and statistical significance in production.",
            category: "MLOps",
            tools: ["MLflow", "FastAPI", "Docker"],
            projectIdea: "Deploy a monitored Bayesian recommendation service",
        },
    ]);

    // 6. Industry Recommendation Cache
    const userUnits = await db.select({ name: units.name }).from(units).where(eq(units.userId, userId));
    const unitNames = userUnits.map((u) => u.name).sort();
    const unitSignature = unitNames.length > 0 ? unitNames.join("|") : "Probability & Statistics";

    await db
        .insert(industryRecommendationCache)
        .values({
            userId,
            unitSignature,
            recommendations: [
                {
                    title: "Data Scientist",
                    category: "AI & Analytics",
                    pitch: "Turn probability theory and statistical inference into production experimentation and ML models.",
                    connectedUnits: unitNames.length > 0 ? unitNames : ["Probability & Statistics"],
                    industryRoles: ["Data Scientist", "Quantitative Analyst", "ML Engineer"],
                },
            ],
        })
        .onConflictDoNothing();

    console.log("Demo account seeded successfully!");
    process.exit(0);
}

seedDemoAccount().catch((err) => {
    console.error("Failed to seed demo account:", err);
    process.exit(1);
});
