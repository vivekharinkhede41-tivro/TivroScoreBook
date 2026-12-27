import tivroLogo from '../../assets/images/tivro_scorebook_logo_1798339223423.jpg';

export function AppLogo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <img
      src={tivroLogo}
      alt="TIVRO Scorebook"
      className={`object-cover rounded-xl bg-[#0B1220] select-none ${className}`}
      draggable={false}
    />
  );
}
