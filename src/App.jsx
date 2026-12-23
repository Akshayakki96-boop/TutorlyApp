import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { ThemeProvider } from './context/ThemeContext'
import Navigation from './components/Navigation'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import CookieBanner from './components/CookieBanner'
import FloatingChat from './components/FloatingChat'
import ProtectedRoute from './components/admin/ProtectedRoute'
import StudentProtectedRoute from './components/student/StudentProtectedRoute'
import TeacherProtectedRoute from './components/teacher/TeacherProtectedRoute'
import AdminLayout from './components/admin/AdminLayout'
import OrganizationSchema from './components/OrganizationSchema'
import { initializeDailyFactsSystem } from './lib/dailyFactsManager'
import { setCanonicalUrl } from './lib/metaTagManager'
import { getGoogleClientId } from './lib/googleAuthUtils'

const Home = lazy(() => import('./pages/Home'))
const Services = lazy(() => import('./pages/Services'))
const AboutUs = lazy(() => import('./pages/AboutUs'))
const CourseFees = lazy(() => import('./pages/CourseFees'))
const ContactUs = lazy(() => import('./pages/ContactUs'))
const TestimonialsPage = lazy(() => import('./pages/TestimonialsPage'))
const CourseCatalog = lazy(() => import('./pages/CourseCatalog'))
const StudentDash = lazy(() => import('./pages/StudentDashboard'))
const StudentLogin = lazy(() => import('./pages/StudentLogin'))
const StudentResetPassword = lazy(() => import('./pages/StudentResetPassword'))
const StudentRegister = lazy(() => import('./pages/StudentRegister'))
const StudentPayment = lazy(() => import('./pages/StudentPayment'))
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'))
const PaymentCancel = lazy(() => import('./pages/PaymentCancel'))
const TutorLogin = lazy(() => import('./pages/TutorLogin'))
const TeacherApplication = lazy(() => import('./pages/TeacherApplication'))
const TutorDash = lazy(() => import('./pages/TutorDashboard'))
const TeacherAvailability = lazy(() => import('./pages/TeacherAvailability'))
const ParentPortal = lazy(() => import('./pages/ParentPortal'))
const Blogs = lazy(() => import('./pages/Blogs'))
const BlogDetail = lazy(() => import('./pages/BlogDetail'))
const GCSEMathsTutor = lazy(() => import('./pages/GCSEMathsTutor'))
const MathsALevelTutor = lazy(() => import('./pages/MathsALevelTutor'))
const MathsTutor = lazy(() => import('./pages/MathsTutor'))
const DailyMathFacts = lazy(() => import('./pages/DailyMathFacts'))
const QuizBrowser = lazy(() => import('./pages/QuizBrowser'))
const QuizPlayer = lazy(() => import('./pages/QuizPlayer'))
const QuizResults = lazy(() => import('./pages/QuizResults'))
const StudentProfileCompletion = lazy(() => import('./pages/StudentProfileCompletion'))
const NotFound = lazy(() => import('./pages/NotFound'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminRegister = lazy(() => import('./pages/admin/AdminRegister'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminLeads = lazy(() => import('./pages/admin/AdminLeads'))
const AdminLeadDetail = lazy(() => import('./pages/admin/AdminLeadDetail'))
const AdminTeachers = lazy(() => import('./pages/admin/AdminTeachers'))
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'))
const AdminFindTeachers = lazy(() => import('./pages/admin/AdminFindTeachers'))
const AdminAssignClass = lazy(() => import('./pages/admin/AdminAssignClass'))
const AdminClassesManager = lazy(() => import('./pages/admin/AdminClassesManager'))
const AdminDemo = lazy(() => import('./pages/admin/AdminDemo'))
const AdminRetellWebhook = lazy(() => import('./pages/admin/AdminRetellWebhook'))

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-medium">Loading…</p>
      </div>
    </div>
  )
}

export default function App() {
  const googleClientId = getGoogleClientId()
  
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <ThemeProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </ThemeProvider>
    </GoogleOAuthProvider>
  )
}

function AppShell() {
  const location = useLocation()
  
  // Initialize daily facts system on app load
  useEffect(() => {
    initializeDailyFactsSystem()
  }, [])

  useEffect(() => {
    setCanonicalUrl(location.pathname)
  }, [location.pathname])
  
  const isAdminPath = location.pathname.startsWith('/admin')
  const isLoginOrRegistrationPath = /\/(login|register)\/?$/.test(location.pathname)
  const isQuizPath = location.pathname.startsWith('/quiz/') && !location.pathname.includes('/quiz/results')
  const isStudentAuthPath = ['/student/login', '/student/reset-password', '/student/register', '/student/payment', '/payment/success', '/payment/cancel', '/teacher/login'].includes(location.pathname)
  const isNoSchemaPath = location.pathname === '/daily-math-facts' || location.pathname === '/quiz'

  return (
    <>
      {!isNoSchemaPath && <OrganizationSchema />}
      {!isAdminPath && !isStudentAuthPath && !isQuizPath && <Navigation />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<CourseCatalog />} />
          <Route path="/services" element={<Services />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/course-fees" element={<CourseFees />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/testimonials" element={<TestimonialsPage />} />

          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/student/reset-password" element={<StudentResetPassword />} />
          <Route path="/student/register" element={<StudentRegister />} />
          <Route path="/student/payment" element={<StudentPayment />} />
          <Route path="/payment/success" element={<PaymentSuccess />} />
          <Route path="/payment/cancel" element={<PaymentCancel />} />
          <Route path="/teacher/login" element={<TutorLogin />} />
          <Route path="/teacher/apply" element={<TeacherApplication />} />
          <Route element={<StudentProtectedRoute />}>
            <Route path="/student-dashboard" element={<StudentDash />} />
            <Route path="/student/profile-completion" element={<StudentProfileCompletion />} />
          </Route>

          <Route element={<TeacherProtectedRoute />}>
            <Route path="/tutor-dashboard" element={<TutorDash />} />
            <Route path="/teacher/availability" element={<TeacherAvailability />} />
          </Route>
          <Route path="/parent-portal" element={<ParentPortal />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/blogs/:slug" element={<BlogDetail />} />
          <Route path="/gcse-maths-tutor" element={<GCSEMathsTutor />} />
          <Route path="/maths-a-level-tutor" element={<MathsALevelTutor />} />
          <Route path="/maths-tutor" element={<MathsTutor />} />
          <Route path="/daily-math-facts" element={<DailyMathFacts />} />
          <Route path="/quiz" element={<QuizBrowser />} />
          <Route path="/quiz/:quizId" element={<QuizPlayer />} />
          <Route path="/quiz/results/:quizId" element={<QuizResults />} />

          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/register" element={<AdminRegister />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/leads" element={<AdminLeads />} />
              <Route path="/admin/leads/:id" element={<AdminLeadDetail />} />
              <Route path="/admin/teachers" element={<AdminTeachers />} />
              <Route path="/admin/students" element={<AdminStudents />} />
              <Route path="/admin/schedule/find-teachers" element={<AdminFindTeachers />} />
              <Route path="/admin/schedule/assign-class" element={<AdminAssignClass />} />
              <Route path="/admin/schedule/classes" element={<AdminClassesManager />} />
              <Route path="/admin/demo" element={<AdminDemo />} />
              <Route path="/admin/retell-webhook" element={<AdminRetellWebhook />} />
            </Route>
          </Route>

          <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isLoginOrRegistrationPath && <Footer />}
      {!isAdminPath && !isStudentAuthPath && !isQuizPath && <ScrollToTop />}
      {!isAdminPath && !isStudentAuthPath && !isQuizPath && <CookieBanner />}
      {!isAdminPath && !isStudentAuthPath && !isQuizPath && <FloatingChat />}
    </>
  )
}
