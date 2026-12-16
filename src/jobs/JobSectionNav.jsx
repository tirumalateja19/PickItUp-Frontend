// A row of chips that jumps to a section of the job page. Phone only: on a large
// screen the whole page is visible, so it is hidden there.
const JobSectionNav = ({ items }) => (
  <nav
    aria-label="Sections"
    className="sticky top-0 z-20 -mx-3 border-b border-gray-200 bg-white/95 px-3 py-2 backdrop-blur sm:hidden"
  >
    <div className="flex gap-2 overflow-x-auto">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() =>
            document
              .getElementById(item.id)
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="min-h-10 shrink-0 rounded-full border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 transition active:bg-gray-100"
        >
          {item.label}
        </button>
      ))}
    </div>
  </nav>
);

export default JobSectionNav;
