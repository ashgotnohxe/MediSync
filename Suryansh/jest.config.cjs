module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/__tests__/setupTests.js"],
  testMatch: ["<rootDir>/src/__tests__/**/*.test.{js,jsx}"],
  moduleNameMapper: {
    "\\.(css|less|scss|sass)$": "<rootDir>/src/__tests__/styleMock.js",
    "\\.(png|jpg|jpeg|gif|svg)$": "<rootDir>/src/__tests__/styleMock.js",
  },
  transform: {
    "^.+\\.[jt]sx?$": "babel-jest",
  },
  collectCoverageFrom: [
    "src/components/Auth.jsx",
    "src/components/Home.jsx",
    "src/components/Navbar.jsx",
    "src/components/DoctorsPage.jsx",
    "src/components/HistoryPage.jsx",
    "src/components/ProtectedRoute.jsx",
    "src/components/common/Input.jsx",
    "src/components/common/Modal.jsx",
    "src/context/AuthContext.jsx",
    "src/hooks/useFetch.js",
    "src/hooks/useDebounce.js",
    "src/services/authService.js",
  ],
};
