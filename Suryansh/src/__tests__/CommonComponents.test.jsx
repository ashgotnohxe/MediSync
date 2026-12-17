import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Input from "../components/common/Input";
import Modal from "../components/common/Modal";

describe("Reusable Input component", () => {
  test("renders label, required marker, value, and calls onChange", async () => {
    const handleChange = jest.fn();
    const user = userEvent.setup();

    render(
      <Input
        label="Patient Name"
        name="patientName"
        value=""
        onChange={handleChange}
        placeholder="Enter name"
        required
      />
    );

    expect(screen.getByText("*")).toBeInTheDocument();
    const input = screen.getByLabelText(/patient name/i);
    await user.type(input, "A");
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  test("displays error message and attaches inputRef", () => {
    const ref = createRef();

    render(
      <Input
        label="Email"
        name="email"
        value=""
        onChange={() => {}}
        error="Email is required"
        inputRef={ref}
      />
    );

    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveClass("reusable-input-error");
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });
});

describe("Reusable Modal component", () => {
  test("does not render when isOpen is false", () => {
    render(
      <Modal isOpen={false} onClose={jest.fn()} title="Hidden Modal">
        <p>Secret Content</p>
      </Modal>
    );

    expect(screen.queryByText("Hidden Modal")).not.toBeInTheDocument();
  });

  test("opens when isOpen is true and closes on Close button or overlay click", async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();

    const { container } = render(
      <Modal isOpen={true} onClose={onClose} title="Confirm Action">
        <p>Modal body text</p>
      </Modal>
    );

    expect(screen.getByText("Confirm Action")).toBeInTheDocument();
    expect(screen.getByText("Modal body text")).toBeInTheDocument();

    // Clicking inside modal content should not trigger onClose
    await user.click(screen.getByText("Modal body text"));
    expect(onClose).not.toHaveBeenCalled();

    // Clicking Close button triggers onClose
    await user.click(screen.getByRole("button", { name: /^close$/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    // Clicking overlay triggers onClose
    const overlay = container.querySelector(".modal-overlay");
    await user.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
