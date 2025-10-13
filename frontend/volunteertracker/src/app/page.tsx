// app/page.tsx
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 text-gray-900 dark:text-white">
            Volunteer Hour Tracker
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Track and manage volunteer hours for students, teachers, and schools
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/student"
            className="group bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
          >
            <div className="text-4xl mb-4">🎓</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
              Student
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Log your volunteer hours and track your progress
            </p>
            <div className="mt-4 text-blue-600 dark:text-blue-400 font-medium group-hover:translate-x-1 transition-transform inline-block">
              Enter →
            </div>
          </Link>

          <Link
            href="/teacher"
            className="group bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
          >
            <div className="text-4xl mb-4">👨🏫</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
              Teacher
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Review and approve student volunteer entries
            </p>
            <div className="mt-4 text-blue-600 dark:text-blue-400 font-medium group-hover:translate-x-1 transition-transform inline-block">
              Enter →
            </div>
          </Link>

          <Link
            href="/school"
            className="group bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
          >
            <div className="text-4xl mb-4">🏫</div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
              School Admin
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              View analytics and manage school-wide volunteer data
            </p>
            <div className="mt-4 text-blue-600 dark:text-blue-400 font-medium group-hover:translate-x-1 transition-transform inline-block">
              Enter →
            </div>
          </Link>
        </div>

        <div className="mt-12 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>Demo Application — Choose a role to get started</p>
        </div>
      </div>
    </div>
  );
}
