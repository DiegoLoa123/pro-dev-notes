import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex h-dvh flex-col items-center overflow-y-auto bg-gray-900 px-6 text-white">
      <div className="m-auto text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-400">
          Error 404
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
          Página no encontrada
        </h1>
        <p className="mt-4 text-base text-gray-400">
          Lo sentimos, la página que buscas no existe o ha sido movida.
        </p>
        <div className="mt-6 flex items-center justify-center gap-x-4">
          <Link
            to="/notes"
            className="rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-colors"
          >
            Volver a Notas
          </Link>
        </div>
      </div>
    </div>
  );
}