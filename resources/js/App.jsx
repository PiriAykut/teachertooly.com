import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter as Router, Navigate, Routes, Route, Outlet as RouterOutlet, useLocation } from "react-router-dom";

import { ProDialog } from "./components/Account";
import Outlet from "./pages/Outlet";
import SmartBoard from "./pages/SmartBoard";

import NotFound from "./pages/NotFound";

// The licence texts are only downloaded when someone opens that page.
const Licenses = lazy(() => import("./pages/Licenses"));
// The same for the teacher's analytics and its words.
const MyAnalytics = lazy(() => import("./pages/MyAnalytics"));
import { ForgotPassword, Login, Register, ResetPassword } from "./pages/Auth";
import Profile from "./pages/Profile";
import Checkout from "./pages/Checkout";
import Pair from "./pages/Pair";
import Privacy from "./pages/Privacy";
import ClassList from "./pages/ClassList";
import StudentEdit from "./pages/StudentEdit";
import ClassBulkEdit from "./pages/ClassBulkEdit";



// Seeing this at all means an old service worker answered "/" with the app: it is removed,
// with what it kept, before the one reload. A second time goes to the board, never round again.
async function leaveForHome() {
  if (Date.now() - Number(sessionStorage.getItem("ftt_home") || 0) < 10000) return window.location.replace("/board");
  sessionStorage.setItem("ftt_home", String(Date.now()));
  try {
    const workers = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(workers.map((worker) => worker.unregister()));
    await Promise.all((await window.caches?.keys() ?? []).map((key) => window.caches.delete(key)));
  } catch {
    // Reload anyway.
  }
  return window.location.replace("/");
}

function Home() {
  useEffect(() => { leaveForHome(); }, []);
  return null;
}

function ClassroomLayout() {
  const { pathname } = useLocation();
  const isBoard = /^\/board\/?$/i.test(pathname);

  return (
    <>
      <div hidden={!isBoard}>
        <SmartBoard active={isBoard} />
      </div>
      <RouterOutlet />
      {!isBoard && <ProDialog />}
    </>
  );
}

const App = () => {
  return (
    <>
      <Router>
        <Routes>
          <Route element={<ClassroomLayout />}>
            <Route element={<Outlet />}>
              <Route path="/licenses" element={<Suspense fallback={null}><Licenses /></Suspense>} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/analytics" element={<Suspense fallback={null}><MyAnalytics /></Suspense>} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/class" element={<ClassList />} />
              <Route path="/class/add" element={<StudentEdit />} />
              <Route path="/class/edit/:classId/:index" element={<StudentEdit />} />
              <Route path="/class/bulk/:classId" element={<ClassBulkEdit />} />
              <Route path="/pair" element={<Pair />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            {["classclock", "stopwatch", "timer", "randomnames", "soundrecording", "volumemeter"].map((tool) => (
              <Route key={tool} path={tool} element={<Navigate to={`/board?tool=${tool}`} replace />} />
            ))}
            <Route path="/board" element={<></>} />
            {/* "/" is the landing page, made by Laravel: reaching it inside the app loads it. */}
            <Route index element={<Home />} />
          </Route>
        </Routes>
      </Router>
    </>
  );
};

export default App;
