import { render } from "@testing-library/react";
import { Spinner } from "../Spinner";

describe("Spinner", () => {
  it("renders an SVG element", () => {
    const { container } = render(<Spinner />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("applies default size class", () => {
    const { container } = render(<Spinner />);
    expect(container.querySelector("svg")).toHaveClass("w-6", "h-6");
  });

  it("applies custom className", () => {
    const { container } = render(<Spinner className="w-10 h-10 text-blue-400" />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveClass("w-10", "h-10", "text-blue-400");
  });

  it("has animate-spin class", () => {
    const { container } = render(<Spinner />);
    expect(container.querySelector("svg")).toHaveClass("animate-spin");
  });
});
