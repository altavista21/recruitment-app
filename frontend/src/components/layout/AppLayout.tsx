import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Toaster } from 'react-hot-toast';

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-zinc-50">
      <Sidebar />
      <main className="ml-64 p-6 transition-all duration-300">
        <Outlet />
      </main>
      <Toaster position="top-right" />
    </div>
  );
}
