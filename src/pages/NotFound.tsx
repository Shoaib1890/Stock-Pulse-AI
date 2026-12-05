import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9FA] dark:bg-[#090C10]">
      <div className="text-center">
        <h1 className="text-4xl font-bold font-mono mb-4 text-neutral-900 dark:text-white">
          404
        </h1>
        <p className="text-base text-neutral-500 dark:text-neutral-400 mb-4">
          Oops! Page not found
        </p>
        <a
          href="/"
          className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          Return to StockPulse
        </a>
      </div>
    </div>
  );
};

export default NotFound;
