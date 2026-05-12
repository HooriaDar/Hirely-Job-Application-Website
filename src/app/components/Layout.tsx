import { Outlet } from 'react-router';
import { Header } from './Header';
import { Footer } from './Footer';
import { FloatingSupportButton } from './FloatingSupportButton';

export function Layout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <FloatingSupportButton />
      <Footer />
    </div>
  );
}
