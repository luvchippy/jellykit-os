import Link from 'next/link';
import { ShellClient } from '@/components/ShellClient';

export default function NotFound() {
  return (
    <ShellClient locale="en" crumb="404" home="/">
      <div className="page">
        <div className="card stub">
          <h2>404</h2>
          <p style={{ marginTop: 8 }}>
            That page does not exist. Try <kbd>Ctrl</kbd> + <kbd>K</kbd>, or head back home.
          </p>
          <div style={{ marginTop: 16 }}>
            <Link className="btn btn-primary" href="/">Back to home</Link>
          </div>
        </div>
      </div>
    </ShellClient>
  );
}
