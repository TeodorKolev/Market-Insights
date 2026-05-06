import { useForm } from "react-hook-form";
import { Spinner } from "./Spinner";

interface FormValues {
  symbol: string;
}

interface Props {
  onSearch: (symbol: string) => void;
  isLoading: boolean;
}

export function SearchForm({ onSearch, isLoading }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>();

  return (
    <div className="w-full">
      <form
        onSubmit={handleSubmit((v) => onSearch(v.symbol.trim().toUpperCase()))}
        className="flex gap-2"
      >
        <input
          {...register("symbol", { required: "Symbol is required", maxLength: 20 })}
          placeholder="BTC, ETH, SOL…"
          disabled={isLoading}
          className="flex-1 px-4 py-3 rounded-xl bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 transition-colors text-base"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="px-5 py-3 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-500 active:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2 whitespace-nowrap"
        >
          {isLoading ? (
            <>
              <Spinner className="w-4 h-4" />
              <span>Loading…</span>
            </>
          ) : (
            "Search"
          )}
        </button>
      </form>
      {errors.symbol && (
        <p className="mt-2 text-red-400 text-sm">{errors.symbol.message}</p>
      )}
    </div>
  );
}
