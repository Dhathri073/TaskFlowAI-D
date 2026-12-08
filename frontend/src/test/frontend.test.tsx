import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { EmptyState, PriorityBadge, StatCard } from "../components/ui/Primitives";
import { fmtDate, isOverdue } from "../utils/format";
import LoginPage from "../pages/LoginPage";
import { vi } from "vitest";

// Mock the api module so login does not hit the network.
vi.mock("../services/api", () => ({
  authApi: {
    login: vi.fn(),
    me: vi.fn(),
  },
}));

describe("UI primitives", () => {
  it("renders StatCard with label and value", () => {
    render(<StatCard label="Total tasks" value={42} />);
    expect(screen.getByText("Total tasks")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("renders EmptyState with title and description", () => {
    render(
      <EmptyState
        title="No tasks found"
        description="Create your first task."
      />,
    );
    expect(screen.getByText("No tasks found")).toBeInTheDocument();
    expect(screen.getByText("Create your first task.")).toBeInTheDocument();
  });

  it("renders priority badges", () => {
    const { container } = render(
      <div>
        <PriorityBadge priority="high" />
        <PriorityBadge priority="low" />
      </div>,
    );
    expect(container.textContent).toContain("high");
    expect(container.textContent).toContain("low");
  });
});

describe("Login workflow", () => {
  it("renders the login form with demo credentials prefilled", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );
    expect(screen.getByText("TaskFlow AI")).toBeInTheDocument();
    expect(
      (screen.getByLabelText(/email/i) as HTMLInputElement).value,
    ).toBe("demo@taskflow.ai");
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText("demo@taskflow.ai / Demo1234!")).toBeInTheDocument();
  });
});

describe("Date formatting utils", () => {
  it("formats ISO dates", () => {
    const result = fmtDate("2025-01-15T10:00:00Z");
    expect(result).toMatch(/15 Jan 2025|Jan 15, 2025/);
  });

  it("detects overdue deadlines", () => {
    expect(isOverdue("2000-01-01T00:00:00Z")).toBe(true);
    expect(isOverdue("2999-01-01T00:00:00Z")).toBe(false);
    expect(isOverdue(null)).toBe(false);
  });
});
