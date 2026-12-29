import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it } from "vitest"
import { AuthProvider } from "@/app/AuthContext"
import { ProgressionProvider } from "@/app/ProgressionContext"
import { AppRoutes } from "@/app/App"
import { ToastProvider } from "@/components/ui/toast"

function renderAt(initialPath: string) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <ProgressionProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <AppRoutes />
          </MemoryRouter>
        </ProgressionProvider>
      </AuthProvider>
    </ToastProvider>
  )
}

describe("Frontend Authentication & Route Guards", () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it("redirects unauthenticated user from protected /dashboard to /login", async () => {
    renderAt("/dashboard")
    await waitFor(() => {
      expect(screen.getByText("Sign in to your account")).toBeInTheDocument()
    })
  })

  it("validates required fields on LoginPage", async () => {
    renderAt("/login")
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sign In" })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }))
    expect(screen.getByText("Email address is required.")).toBeInTheDocument()
    expect(screen.getByText("Password is required.")).toBeInTheDocument()
  })

  it("validates mismatched passwords and toggles password visibility on RegisterPage", async () => {
    renderAt("/register")
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create Account" })).toBeInTheDocument()
    })

    const pwInput = screen.getByLabelText(/^Password/) as HTMLInputElement
    expect(pwInput.type).toBe("password")
    fireEvent.click(screen.getByRole("button", { name: "Show Password" }))
    expect(pwInput.type).toBe("text")

    fireEvent.change(screen.getByLabelText(/^Full name/), { target: { value: "Priya Sharma" } })
    fireEvent.change(screen.getByLabelText(/^Email address/), { target: { value: "priya@example.com" } })
    fireEvent.change(pwInput, { target: { value: "StrongPassword#2026" } })
    fireEvent.change(screen.getByLabelText(/^Confirm password/), { target: { value: "DifferentPass" } })

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }))
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument()
  })
})
