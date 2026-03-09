const CATEGORY_OPTIONS = [
  { value: '', label: 'All categories' },
  { value: '1', label: 'Conflict' },
  { value: '2', label: 'Protest' },
  { value: '3', label: 'Natural Disaster' },
  { value: '4', label: 'Accident' },
  { value: '5', label: 'Politics' },
  { value: '6', label: 'Environment' },
  { value: '7', label: 'Public Safety' },
];

export default function Filters({
  filters,
  onChange,
  onCitySearch,
  onRadiusSearch,
  onResetMap,
  onShowLive,
  canRunRadiusSearch,
}) {
  const update = (key, value) => {
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  const liveMinutesValue = Number(filters.liveMinutes) || 10;

  return (
    <section className="filters-panel">
      <div className="filter-row">
        <label htmlFor="category-select">Category</label>
        <select
            id="category-select"
            value={filters.category}
            onChange={(event) => update('category', event.target.value)}
        >
          {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
          ))}
        </select>
        <label>
          <input
              type="checkbox"
              checked={filters.clustering}
              onChange={(event) => update('clustering', event.target.checked)}
          />
          Clustering
        </label>

        <label>
          <input
              type="checkbox"
              checked={filters.heatmap}
              onChange={(event) => update('heatmap', event.target.checked)}
          />
          Heatmap
        </label>

        <label>
          <input
              type="checkbox"
              checked={filters.liveOnlyRecent}
              onChange={(event) => update('liveOnlyRecent', event.target.checked)}
          />
          Last N minutes
        </label>

        <input
            type="number"
            min="1"
            max="1440"
            value={liveMinutesValue}
            onChange={(event) => update('liveMinutes', Number(event.target.value) || 10)}
            disabled={!filters.liveOnlyRecent}
        />

        <button type="button" onClick={onShowLive}>
          Live Feed
        </button>
      </div>

      <div className="filter-row">
        <label htmlFor="radius-input">Radius: {filters.radius} km</label>
        <input
            id="radius-input"
            type="range"
            min="1"
            max="250"
            value={filters.radius}
            onChange={(event) => update('radius', Number(event.target.value))}
        />
        <label htmlFor="city-input">City</label>
        <input
          id="city-input"
          type="text"
          value={filters.city}
          placeholder="Search city"
          onChange={(event) => update('city', event.target.value)}
        />
        <button type="button" onClick={onCitySearch}>
          Search City
        </button>
      </div>

      <div className="filter-row toggles">

      </div>
    </section>
  );
}
