import { Link } from 'react-router';
import { LifeBuoy } from 'lucide-react';
import { Button } from './ui/button';

export function FloatingSupportButton() {
  return (
    <Button
      asChild
      size="icon"
      className="fixed bottom-6 right-6 z-50 h-12 w-12 rounded-full shadow-lg"
      title="Open support documentation"
      aria-label="Open support documentation"
    >
      <Link to="/support">
        <LifeBuoy className="h-5 w-5" />
      </Link>
    </Button>
  );
}
