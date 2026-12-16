import Link from "next/link";
import { Calendar, ChevronRight, Trophy } from "lucide-react";
import { getQuizPosts } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Amazon & Flipkart Quiz Answers Today | SmartNivad",
  description:
    "Verified daily quiz answers for Amazon Funzone and Flipkart Daily Trivia.",
  alternates: { canonical: "/quiz-answers" },
};

const PLATFORM_STYLE: Record<string, { label: string; cls: string }> = {
  AMAZON: {
    label: "Amazon",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  FLIPKART: {
    label: "Flipkart",
    cls: "bg-blue-50 text-blue-700 border-blue-200",
  },
  OTHER: {
    label: "Other",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

function formatQuizDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-IN", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function QuizAnswersPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string }>;
}) {
  const { platform = "" } = await searchParams;
  const normalizedPlatform = platform.toUpperCase();
  const posts = await getQuizPosts(50);

  const filteredPosts =
    normalizedPlatform === "AMAZON" || normalizedPlatform === "FLIPKART"
      ? posts.filter((q) => q.platform === normalizedPlatform)
      : posts;

  const today = new Date();
  const todayPosts = filteredPosts.filter((q) => {
    const d = new Date(q.quizDate);
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  });
  const archivePosts = filteredPosts.filter((q) => !todayPosts.includes(q));

  return (
    <div className="bg-[#f6f8fb] min-h-screen px-3 sm:px-5 py-6 text-slate-900">
      <div className="max-w-[1280px] mx-auto">
        <nav
          aria-label="Breadcrumb"
          className="flex gap-2 text-xs text-slate-600 mb-3"
        >
          <Link href="/" className="hover:text-blue-700">
            Home
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-700">Quiz Answers</span>
        </nav>

        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
            Daily Quiz Answers
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">
            Amazon Funzone and Flipkart Daily Trivia answers updated when
            quizzes go live.
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { key: "", label: "All Quizzes" },
              { key: "AMAZON", label: "Amazon Quiz" },
              { key: "FLIPKART", label: "Flipkart Quiz" },
            ].map((tab) => (
              <Link
                key={tab.key || "all"}
                href={
                  tab.key
                    ? `/quiz-answers?platform=${tab.key}`
                    : "/quiz-answers"
                }
                className={`px-3.5 py-1.5 rounded-md border text-xs font-bold ${
                  normalizedPlatform === tab.key ||
                  (!normalizedPlatform && !tab.key)
                    ? "bg-[#0f2942] text-white border-[#0f2942]"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </div>

        {todayPosts.length > 0 && (
          <section className="mb-6">
            <h2 className="text-lg font-extrabold text-slate-900 mb-3">
              Today&apos;s Live Quizzes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {todayPosts.map((quiz) => {
                const cfg =
                  PLATFORM_STYLE[quiz.platform] ?? PLATFORM_STYLE.OTHER;
                const qaPairs =
                  (quiz.qaPairs as Array<{
                    question: string;
                    answer: string;
                  }>) || [];
                return (
                  <div
                    key={quiz.id}
                    className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`px-2.5 py-0.5 rounded border text-xs font-bold ${cfg.cls}`}
                        >
                          {cfg.label}
                        </span>
                        {quiz.prize && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <Trophy size={13} /> {quiz.prize}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mb-3">
                        {quiz.title}
                      </h3>
                      <div className="space-y-2 mb-4">
                        {qaPairs.slice(0, 2).map((qa, i) => (
                          <div
                            key={i}
                            className="bg-slate-50 border border-slate-200 rounded p-2.5 text-xs"
                          >
                            <p className="text-slate-600 mb-1">
                              Q{i + 1}: {qa.question}
                            </p>
                            <p className="font-bold text-emerald-700">
                              ✓ {qa.answer}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <Link
                      href={`/quiz-answers/${quiz.slug}`}
                      className="inline-flex items-center justify-center gap-1 rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white py-2 px-4 text-xs font-bold"
                    >
                      View All {qaPairs.length} Answers{" "}
                      <ChevronRight size={14} />
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {archivePosts.length > 0 && (
          <section className="mb-6">
            <h2 className="text-lg font-extrabold text-slate-900 mb-3">
              Quiz Archive
            </h2>
            <div className="space-y-2.5">
              {archivePosts.map((quiz) => {
                const cfg =
                  PLATFORM_STYLE[quiz.platform] ?? PLATFORM_STYLE.OTHER;
                const qaPairs =
                  (quiz.qaPairs as Array<{
                    question: string;
                    answer: string;
                  }>) || [];
                return (
                  <Link
                    key={quiz.id}
                    href={`/quiz-answers/${quiz.slug}`}
                    className="bg-white border border-slate-200 rounded-lg p-3.5 hover:border-blue-500 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-bold ${cfg.cls}`}
                        >
                          {cfg.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Calendar size={11} /> {formatQuizDate(quiz.quizDate)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {quiz.title}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-blue-700 shrink-0">
                      {qaPairs.length} Q&amp;A →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {filteredPosts.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500 mb-6">
            No quiz posts published yet.
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            How to Play Amazon &amp; Flipkart Quizzes
          </h2>
          <div className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              <strong className="text-slate-900">Amazon Funzone Quiz:</strong>{" "}
              Open the Amazon app, go to Funzone, choose the daily quiz and
              submit answers before the daily cutoff.
            </p>
            <p>
              <strong className="text-slate-900">Flipkart Daily Trivia:</strong>{" "}
              Open the Flipkart app, visit Games Zone, and complete Daily Trivia
              to earn eligible SuperCoins.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
