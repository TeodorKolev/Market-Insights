import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchForm } from "../SearchForm";

describe("SearchForm", () => {
  it("renders input and button", () => {
    render(<SearchForm onSearch={vi.fn()} isLoading={false} />);
    expect(screen.getByPlaceholderText(/BTC/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /search/i })).toBeInTheDocument();
  });

  it("calls onSearch with uppercased trimmed symbol on submit", async () => {
    const onSearch = vi.fn();
    render(<SearchForm onSearch={onSearch} isLoading={false} />);

    await userEvent.type(screen.getByPlaceholderText(/BTC/i), "  btc  ");
    await userEvent.click(screen.getByRole("button", { name: /search/i }));

    await waitFor(() => expect(onSearch).toHaveBeenCalledWith("BTC"));
  });

  it("shows validation error when submitted empty", async () => {
    render(<SearchForm onSearch={vi.fn()} isLoading={false} />);
    await userEvent.click(screen.getByRole("button", { name: /search/i }));
    await waitFor(() => expect(screen.getByText("Symbol is required")).toBeInTheDocument());
  });

  it("disables input and button while loading", () => {
    render(<SearchForm onSearch={vi.fn()} isLoading={true} />);
    expect(screen.getByPlaceholderText(/BTC/i)).toBeDisabled();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("shows spinner and loading text while loading", () => {
    const { container } = render(<SearchForm onSearch={vi.fn()} isLoading={true} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("shows Search text when not loading", () => {
    render(<SearchForm onSearch={vi.fn()} isLoading={false} />);
    expect(screen.getByText("Search")).toBeInTheDocument();
  });
});
