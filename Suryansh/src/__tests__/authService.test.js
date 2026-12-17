import axiosClient from "../api/axiosClient";
import { loginUser, registerUser, syncPatientProfile } from "../services/authService";

jest.mock("../api/axiosClient");

describe("authService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("loginUser posts credentials to /login", async () => {
    axiosClient.post.mockResolvedValue({ data: { accessToken: "tok", user: { id: 1 } } });

    const res = await loginUser({ email: "a@b.com", password: "123" });
    expect(axiosClient.post).toHaveBeenCalledWith("/login", { email: "a@b.com", password: "123" });
    expect(res.accessToken).toBe("tok");
  });

  test("registerUser posts user payload to /register", async () => {
    axiosClient.post.mockResolvedValue({ data: { accessToken: "tok2", user: { id: 2 } } });

    const res = await registerUser({
      email: "new@b.com",
      password: "Password1!",
      username: "New User",
      role: "patient",
      phone: "9876543210",
      age: "25",
      bloodGroup: "B+",
    });

    expect(axiosClient.post).toHaveBeenCalledWith(
      "/register",
      expect.objectContaining({
        email: "new@b.com",
        username: "New User",
        name: "New User",
        role: "patient",
      })
    );
    expect(res.accessToken).toBe("tok2");
  });

  test("syncPatientProfile returns null gracefully if request fails", async () => {
    axiosClient.post.mockRejectedValue(new Error("Offline"));
    const res = await syncPatientProfile({ name: "Test" });
    expect(res).toBeNull();
  });
});
