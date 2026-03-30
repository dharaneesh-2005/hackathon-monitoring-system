import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex flex-col items-center justify-center px-4">
      <main className="text-center max-w-2xl">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          AI Hackathon Monitor
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Real-time team progress tracking and AI usage detection system
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/dashboard"
            className="px-8 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg"
          >
            View Dashboard
          </Link>
          <Link
            href="/api/queue/status"
            className="px-8 py-4 bg-white text-gray-700 border border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
          >
            Check Queue Status
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
          <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl mb-2">📸</div>
            <h3 className="font-semibold text-gray-900 mb-1">Screenshot Analysis</h3>
            <p className="text-sm text-gray-600">Every minute, team member screens are analyzed for activity</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl mb-2">🤖</div>
            <h3 className="font-semibold text-gray-900 mb-1">AI Detection</h3>
            <p className="text-sm text-gray-600">Detects if teams are using AI to build their projects</p>
          </div>
          <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="text-2xl mb-2">📊</div>
            <h3 className="font-semibold text-gray-900 mb-1">Progress Tracking</h3>
            <p className="text-sm text-gray-600">15-minute summaries with dual-model assessment</p>
          </div>
        </div>
      </main>

      <footer className="mt-16 text-gray-500 text-sm">
        <p>Powered by Groq AI • Built with Next.js</p>
      </footer>
    </div>
  );
}
