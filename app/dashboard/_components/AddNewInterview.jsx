"use client";
import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from "@/components/ui/textarea";
import { chatSession } from "utils/llmclient";
import { LoaderCircle, Plus, X, ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import CompanySelector from './CompanySelector';

// ─── Preset tech stacks by role ─────────────────────────────────────────────
const ROLE_PRESETS = {
  "Frontend Developer":   ["React", "JavaScript", "TypeScript", "CSS", "Next.js", "HTML"],
  "Backend Developer":   ["Node.js", "Python", "REST APIs", "SQL", "MongoDB", "Docker"],
  "Full Stack Developer":["React", "Node.js", "TypeScript", "PostgreSQL", "REST APIs", "Git"],
  "Data Scientist":      ["Python", "Pandas", "NumPy", "Machine Learning", "SQL", "TensorFlow"],
  "ML Engineer":         ["Python", "TensorFlow", "PyTorch", "MLOps", "Docker", "Scikit-learn"],
  "DevOps Engineer":     ["Docker", "Kubernetes", "CI/CD", "AWS", "Linux", "Terraform"],
  "Android Developer":   ["Kotlin", "Java", "Android SDK", "Jetpack Compose", "REST APIs"],
  "iOS Developer":       ["Swift", "SwiftUI", "Xcode", "REST APIs", "Core Data"],
  "Data Engineer":       ["Python", "Apache Spark", "SQL", "Airflow", "AWS", "Kafka"],
  "Cloud Architect":     ["AWS", "Azure", "GCP", "Terraform", "Kubernetes", "Microservices"],
};

const QUESTION_COUNTS = [5, 8, 10];

function TagBadge({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium">
      {label}
      <button type="button" onClick={onRemove} className="hover:text-red-500 ml-0.5">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

/** Salvages complete Q&A objects from a truncated JSON array string */
function repairTruncatedJson(raw) {
    const results = [];
    const regex = /\{\s*"question"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"answer"\s*:\s*"((?:[^"\\]|\\.)*)"\s*\}/g;
    let match;
    while ((match = regex.exec(raw)) !== null) {
        results.push({ question: match[1], answer: match[2] });
    }
    return results;
}

function AddNewInterview({ trigger = "card" }) {
    const [openDialog, setOpenDialog] = React.useState(false);
    const [jobRole, setJobRole] = React.useState("");
    const [customRole, setCustomRole] = React.useState("");
    const [techTags, setTechTags] = React.useState([]);
    const [tagInput, setTagInput] = React.useState("");
    const [experience, setExperience] = React.useState("");
    const [questionCount, setQuestionCount] = React.useState(5);
    const [loading, setLoading] = React.useState(false);
    const [userEmail, setUserEmail] = React.useState("");
    const [selectedCompanies, setSelectedCompanies] = React.useState([]);
    const [interviewMode, setInterviewMode] = React.useState("company-specific");
    const [weakAreas, setWeakAreas] = React.useState("");
    const [resumeContext, setResumeContext] = React.useState("");
    const Router = useRouter();

    React.useEffect(() => {
        const getCookie = (name) => {
            const value = `; ${document.cookie}`;
            const parts = value.split(`; ${name}=`);
            if (parts.length === 2) return parts.pop().split(';').shift();
        };
        const email = getCookie('user_email');
        if (email) setUserEmail(decodeURIComponent(email));

        fetch('/api/roadmap').then(res => res.json()).then(data => {
            if (data.items) {
              setWeakAreas(data.items.map(i => i.topic).join(', '));
            }
        }).catch(() => {});

        fetch('/api/profile').then(res => res.json()).then(data => {
            const latestCv = data.cvUploads?.[0]?.cvText;
            if (latestCv) setResumeContext(latestCv.slice(0, 6000));
        }).catch(() => {});
    }, []);

    // When a preset role is picked, auto-fill its tech stack
    const handleRoleSelect = (role) => {
        setJobRole(role);
        setCustomRole("");
        if (ROLE_PRESETS[role]) {
            setTechTags(ROLE_PRESETS[role]);
        }
    };

    const addTag = (tag) => {
        const t = tag.trim();
        if (t && !techTags.includes(t)) setTechTags(prev => [...prev, t]);
        setTagInput("");
    };

    const removeTag = (tag) => setTechTags(prev => prev.filter(t => t !== tag));

    const handleTagKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag(tagInput);
        }
    };

    const finalRole = customRole.trim() || jobRole;

    // ── Build the enhanced prompt ────────────────────────────────────────────
    const buildPrompt = () => {
        const expLevel = Number(experience);
        const levelLabel =
            expLevel <= 1 ? "Entry Level (0-1 years)" :
            expLevel <= 3 ? "Junior (2-3 years)" :
            expLevel <= 5 ? "Mid-Level (4-5 years)" :
            expLevel <= 8 ? "Senior (6-8 years)" :
                           "Principal / Staff (9+ years)";

        const techList = techTags.join(", ") || "General software engineering";
        
        let extraInstructions = "";
        if (selectedCompanies.length > 0) {
            if (interviewMode === "company-specific") {
                extraInstructions += `\n7. COMPANY SPECIFIC: Bias questions heavily toward the interview style of: ${selectedCompanies.join(', ')}.`;
            } else {
                extraInstructions += `\n7. COMBINED FOCUS: Mix general questions with expectations for: ${selectedCompanies.join(', ')}.`;
            }
        }
        if (weakAreas) {
            extraInstructions += `\n8. ADAPTIVE WEAKNESS FOCUS: The user has previously struggled with these weak areas: ${weakAreas}. Prioritize these topics and ask deeper questions on them.`;
        }
        if (resumeContext) {
            extraInstructions += `\n9. RESUME-AWARE MODE: Use the resume snapshot below to ask questions about shallow skills, missing proof, unclear project ownership, and role gaps. Do not reveal private resume text verbatim.\nResume Snapshot:\n${resumeContext}`;
        }

        return `You are an expert technical interviewer hiring for ${finalRole} roles.

Generate exactly ${questionCount} interview questions for:
- Role: ${finalRole}
- Tech Stack: ${techList}
- Experience Level: ${levelLabel}

RULES:
1. Questions must be specific to "${finalRole}" and the tech stack: ${techList}
2. Cover DIFFERENT categories: Technical Concept, Coding, System Design, Debugging, Best Practices
3. ${expLevel >= 5 ? 'Focus on architecture, scalability, trade-offs' : 'Focus on core concepts and implementations'}
4. Answers must be concise: 2-3 sentences max, include one example
5. No generic HR questions
6. Return ONLY a raw JSON array — NO markdown, NO code fences, NO extra text${extraInstructions}

JSON format:
[{"question":"...","answer":"..."}]

Return exactly ${questionCount} items.`;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!finalRole) { alert("Please select or enter a job role."); return; }
        if (techTags.length === 0) { alert("Please add at least one technology/skill."); return; }
        setLoading(true);

        try {
            const prompt = buildPrompt();
            console.log("Prompt →", prompt);

            const result = await chatSession.sendMessage(prompt);
            let responseText = (await result.response.text()).trim()
                .replace(/```json/g, '').replace(/```/g, '').trim();

            console.log("Raw AI response →", responseText);

            let jsonResponse;
            try {
                jsonResponse = JSON.parse(responseText);
            } catch {
                // Try to extract a complete JSON array from the response
                const match = responseText.match(/\[[\s\S]*\]/);
                if (match) {
                    try {
                        jsonResponse = JSON.parse(match[0]);
                    } catch {
                        // JSON was truncated — salvage complete objects
                        const repaired = repairTruncatedJson(responseText);
                        if (repaired.length > 0) jsonResponse = repaired;
                        else throw new Error("AI response was cut off. Please try again.");
                    }
                } else {
                    throw new Error("Could not parse AI response as JSON");
                }
            }

            if (!Array.isArray(jsonResponse) || jsonResponse.length === 0) {
                throw new Error("AI returned empty or invalid question list");
            }

            const techStackSummary = techTags.join(", ");
            const saveRes = await fetch('/api/interviews', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    generatedQuestions: jsonResponse,
                    jobPosition: finalRole,
                    jobDescription: techStackSummary,
                    jobExperience: experience,
                    resumeSnapshot: resumeContext,
                    targetCompany: selectedCompanies.join(', '),
                    roundType: interviewMode,
                }),
            });
            const output = await saveRes.json();
            if (!saveRes.ok || !output.mockId) {
                throw new Error(output.error || "Failed to save interview session");
            }

            setOpenDialog(false);
            Router.push(`/dashboard/interview/${output.mockId}`);
        } catch (error) {
            console.error("Error generating questions:", error);
            alert(`Error: ${error.message || "Failed to generate questions. Please try again."}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            {trigger === "button" ? (
                <Button
                    type="button"
                    className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                    onClick={() => setOpenDialog(true)}
                >
                    <Plus className="w-4 h-4 mr-2" /> Create Interview
                </Button>
            ) : (
                <div
                    className='p-10 border rounded-lg bg-secondary hover:scale-105 hover:shadow-md cursor-pointer transition-all'
                    onClick={() => setOpenDialog(true)}
                >
                    <h2 className='text-lg text-center flex items-center justify-center gap-2'>
                        <Plus className="w-5 h-5" /> Add new
                    </h2>
                </div>
            )}

            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="bg-white max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-2xl">Set Up Your Interview</DialogTitle>
                        <DialogDescription>
                            Pick your role and tech stack — AI will generate tailored questions for you.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={onSubmit} className="space-y-5 pt-2">

                        {/* ── Role Selector ── */}
                        <div>
                            <label className="block text-sm font-medium mb-2">Job Role</label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                                {Object.keys(ROLE_PRESETS).map(role => (
                                    <button
                                        key={role}
                                        type="button"
                                        onClick={() => handleRoleSelect(role)}
                                        className={`text-xs px-2 py-1.5 rounded-lg border transition-all text-left ${
                                            jobRole === role
                                                ? 'bg-blue-600 text-white border-blue-600'
                                                : 'border-gray-200 hover:border-blue-400 hover:bg-blue-50'
                                        }`}
                                    >
                                        {role}
                                    </button>
                                ))}
                            </div>
                            <Input
                                placeholder="Or type a custom role (e.g. Blockchain Developer)"
                                value={customRole}
                                onChange={e => { setCustomRole(e.target.value); setJobRole(""); }}
                            />
                        </div>

                        {/* ── Tech Stack Tags ── */}
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Tech Stack / Skills
                                <span className="text-xs text-gray-400 ml-2">(press Enter or comma to add)</span>
                            </label>
                            <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
                                {techTags.map(tag => (
                                    <TagBadge key={tag} label={tag} onRemove={() => removeTag(tag)} />
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <Input
                                    placeholder="e.g. React, GraphQL, Docker"
                                    value={tagInput}
                                    onChange={e => setTagInput(e.target.value)}
                                    onKeyDown={handleTagKeyDown}
                                />
                                <Button type="button" variant="outline" onClick={() => addTag(tagInput)}>
                                    Add
                                </Button>
                            </div>
                        </div>

                        {/* ── Experience + Question Count ── */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Years of Experience</label>
                                <Input
                                    placeholder="e.g. 3"
                                    type="number"
                                    min="0"
                                    max="50"
                                    required
                                    value={experience}
                                    onChange={e => setExperience(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">Number of Questions</label>
                                <div className="flex gap-2">
                                    {QUESTION_COUNTS.map(n => (
                                        <button
                                            key={n}
                                            type="button"
                                            onClick={() => setQuestionCount(n)}
                                            className={`flex-1 py-2 rounded-lg border text-sm font-semibold transition-all ${
                                                questionCount === n
                                                    ? 'bg-blue-600 text-white border-blue-600'
                                                    : 'border-gray-200 hover:border-blue-400'
                                            }`}
                                        >
                                            {n}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* ── Preview ── */}
                        {finalRole && techTags.length > 0 && experience && (
                            <div className="rounded-lg bg-blue-50 border border-blue-100 p-3 text-xs text-blue-700">
                                <span className="font-semibold">AI will generate:</span> {questionCount} interview questions for a{' '}
                                <span className="font-semibold">{finalRole}</span> with{' '}
                                <span className="font-semibold">{experience} year(s)</span> experience in{' '}
                                <span className="font-semibold">{techTags.slice(0,4).join(', ')}{techTags.length > 4 ? ` +${techTags.length - 4} more` : ''}</span>
                                {resumeContext && <span className="block mt-1 font-semibold">Resume-aware mode is active from your latest CV.</span>}
                            </div>
                        )}
                        
                        <CompanySelector 
                          selectedCompanies={selectedCompanies}
                          setSelectedCompanies={setSelectedCompanies}
                          onModeChange={setInterviewMode}
                        />

                        <div className='flex gap-3 justify-end pt-1'>
                            <Button type="button" variant="ghost" onClick={() => setOpenDialog(false)}>Cancel</Button>
                            <Button type="submit" disabled={loading || !finalRole || techTags.length === 0} className='bg-blue-600 hover:bg-blue-700'>
                                {loading
                                    ? <><LoaderCircle className='animate-spin mr-2 w-4 h-4' /> Generating Questions…</>
                                    : `Generate ${questionCount} Questions`
                                }
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default AddNewInterview;
