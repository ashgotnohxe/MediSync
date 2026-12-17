import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { store } from "../redux/store";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthContext } from "../context/AuthContext";
import Navbar from "../components/Navbar";

function renderNavbar({ authUser = null, props = {} } = {}) {
  const logoutMock = jest.fn();
  const utils = render(
    <Provider store={store}>
      <ThemeProvider>
        <AuthContext.Provider
          value={{
            user: authUser,
            token: authUser ? "tok" : null,
            loading: false,
            error: "",
            isAuthenticated: Boolean(authUser),
            login: jest.fn(),
            signup: jest.fn(),
            logout: logoutMock,
            setError: jest.fn(),
          }}
        >
          <Navbar activePage="History" onNavigate={jest.fn()} {...props} />
        </AuthContext.Provider>
      </ThemeProvider>
    </Provider>
  );
  return { ...utils, logoutMock };
}

describe("Navbar component", () => {
  test("renders navigation links and Sign In button when logged out", () => {
    renderNavbar({ authUser: null });
    expect(screen.getByText("MediSync")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in \/ login/i })).toBeInTheDocument();
  });

  test("redirects protected link clicks to Auth when logged out", async () => {
    const onNavigate = jest.fn();
    const user = userEvent.setup();
    renderNavbar({ authUser: null, props: { onNavigate } });

    await user.click(screen.getByRole("button", { name: /doctors/i }));
    expect(onNavigate).toHaveBeenCalledWith("Auth");
  });

  test("renders username, role badge, and calls logout on click", async () => {
    const onNavigate = jest.fn();
    const user = userEvent.setup();
    const { logoutMock } = renderNavbar({
      authUser: { username: "Rahul Verma", role: "patient" },
      props: { onNavigate },
    });

    expect(screen.getByText(/Rahul Verma/)).toBeInTheDocument();
    expect(screen.getByText("Patient")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /logout/i }));
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith("Home");
  });
});
