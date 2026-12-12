import { Link } from "react-router-dom";
export default function Footer() {
  return (
    <footer className="page-footer">
      <div className="page-container">
        <span>Equipment Lab</span>
        <span>
          <Link to="/about">About</Link>
        </span>
      </div>
    </footer>
  );
}
