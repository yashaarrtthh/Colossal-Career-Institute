
import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  MessageSquareText,
  Settings,
  ShieldCheck,
  Users,
  Video,
  UserRound,
  Award,
  ClipboardCheck,
  Activity,
} from "lucide-react";
import { SignOutButton } from "@/components/signout-button";

const studentLinks = [
  ["Dashboard", "/student/dashboard", LayoutDashboard],
  ["My courses", "/student/courses", BookOpen],
  ["Lectures", "/student/lectures", Video],
  ["Study materials", "/student/materials", FileText],
  ["Tests", "/student/tests", ClipboardList],
  ["Results", "/student/results", Award],
  ["Ask a doubt", "/student/doubts", MessageSquareText],
  ["My profile", "/student/profile", UserRound],
] as const;

const adminLinks = [
  ["Overview", "/admin/dashboard", LayoutDashboard],
  ["Students", "/admin/students", Users],
  ["Enrollments", "/admin/enrollments", ClipboardList],
  ["Courses", "/admin/courses", BookOpen],
  ["Faculty", "/admin/faculty", GraduationCap],
  ["Lectures", "/admin/lectures", Video],
  ["Enquiries", "/admin/enquiries", MessageSquareText],
  ["Materials", "/admin/materials", FileText],
  ["Tests", "/admin/tests", ClipboardList],
  ["Evaluations", "/admin/evaluations", ClipboardCheck],
  ["Exam monitoring", "/admin/monitoring", Activity],
  ["Doubts", "/admin/doubts", MessageSquareText],
  ["Announcements", "/admin/announcements", Megaphone],
  ["Settings", "/admin/settings", Settings],
] as const;

export function PortalSidebar({
  kind,
}: {
  kind: "student" | "admin";
}) {
  const links = kind === "student" ? studentLinks : adminLinks;

  return (
    <aside className="portal-sidebar">
      <h3>{kind === "student" ? "CCI Learning" : "CCI Admin"}</h3>

      <p>
        {kind === "student"
          ? "YOUR STUDY SPACE"
          : "INSTITUTE MANAGEMENT"}
      </p>

      <nav className="portal-nav">
        {links.map(([label, href, Icon]) => (
          <Link key={href} href={href}>
            <Icon size={15} />
            {label}
          </Link>
        ))}
      </nav>

      <SignOutButton />

      <Link href="/" className="portal-nav-home">
        <ShieldCheck size={14} />
        Public website
      </Link>
    </aside>
  );
}
