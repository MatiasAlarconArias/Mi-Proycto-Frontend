import { Outlet } from 'react-router-dom';
import Navbar from '../../Components/Navbar/Navbar';
import './Dashboard.css';

export default function Dashboard() {
  return (
    <div className="dash-root">
      <Navbar />
      <main className="dash-main">
        <Outlet />
      </main>
    </div>
  );
}
