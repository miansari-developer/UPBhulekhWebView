import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { ChevronRightIcon, SearchIcon, CloseIcon } from '../components/Layout';

const PAGE_SIZE = 50;

const DocumentIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
  </svg>
);

const RefreshIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
  </svg>
);

const CachedIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-4H8l5-7v4h3l-5 7z" />
  </svg>
);

const SearchResults = () => {
  const { districtCode, tehsilCode, villageCode } = useParams();
  const {
    isSearchingResults,
    searchResults,
    lastSearchFromCache,
    viewDetail,
    performSearch,
    hydrateLocationFromParams,
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    setSelectedResult
  } = useBhulekh();
  const navigate = useNavigate();

  const [filterText, setFilterText] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;
    if (!selectedVillage) {
      hydrateLocationFromParams(districtCode, tehsilCode, villageCode).then((ok) => {
        if (active && !ok) {
          navigate('/');
        }
      });
    }
    return () => {
      active = false;
    };
  }, [selectedVillage, districtCode, tehsilCode, villageCode, hydrateLocationFromParams, navigate]);

  const validResults = useMemo(
    () => searchResults.filter(Boolean),
    [searchResults]
  );

  const filteredResults = useMemo(() => {
    const q = filterText.trim();
    if (!q) return validResults;
    const lowerQ = q.toLowerCase();
    return validResults.filter((item) => {
      const name = String(item.name || '');
      const father = String(item.father || '');
      const khata = String(item.khata_number || '');
      const khasra = String(item.khasra_no || '');
      const unique = String(item.unique_code || '');
      return (
        name.toLowerCase().includes(lowerQ) ||
        name.includes(q) ||
        father.toLowerCase().includes(lowerQ) ||
        father.includes(q) ||
        khata.includes(q) ||
        khasra.includes(q) ||
        unique.includes(q)
      );
    });
  }, [validResults, filterText]);

  const visibleResults = filteredResults.slice(0, visibleCount);
  const hasMore = visibleCount < filteredResults.length;

  const onResultClick = async (result) => {
    setSelectedResult(result);
    const success = await viewDetail(result);
    if (success) {
      navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/detail`);
    }
  };

  const onRefresh = async () => {
    setVisibleCount(PAGE_SIZE);
    await performSearch(undefined, undefined, { forceRefresh: true });
  };

  const villageName = selectedVillage?.vname || selectedVillage?.village_name || '';
  const locationSummary = [
    selectedDistrict?.district_name,
    selectedTehsil?.tehsil_name,
    villageName
  ]
    .filter(Boolean)
    .join(' » ');

  return (
    <div className="results-container">
      <div className="results-wrapper">
        {isSearchingResults ? (
          <div className="results-state-card">
            <div className="loading-container">
              <div className="spinner" />
              <p className="results-state-text">खोज की जा रही है...</p>
            </div>
          </div>
        ) : validResults.length === 0 ? (
          <div className="results-state-card">
            <div className="results-empty-icon">
              <SearchIcon />
            </div>
            <h3 className="results-empty-title">कोई परिणाम नहीं मिला</h3>
            <p className="results-state-text">
              कृपया खसरा संख्या, खाता संख्या या नाम जाँचकर पुनः प्रयास करें
            </p>
            <button
              type="button"
              className="submit-button results-retry-button"
              onClick={() => navigate(-1)}
            >
              पुनः खोजें
            </button>
          </div>
        ) : (
          <>
            <div className="page-section-header">
              <div className="page-section-icon">
                <DocumentIcon />
              </div>
              <div className="page-section-text">
                <h2 className="page-section-title">
                  {filteredResults.length} परिणाम मिले
                  {lastSearchFromCache && (
                    <span
                      className="cache-indicator"
                      title="सहेजे गए परिणाम से लोड किया गया"
                      aria-label="सहेजे गए परिणाम से लोड किया गया"
                    >
                      <CachedIcon />
                    </span>
                  )}
                </h2>
                <p className="page-section-subtitle">
                  {locationSummary || 'विवरण देखने के लिए किसी कार्ड पर टैप करें'}
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={onRefresh}
                aria-label="ताज़ा डेटा लोड करें"
                title="ताज़ा डेटा लोड करें"
              >
                <RefreshIcon />
              </button>
            </div>

            {validResults.length > 1 && (
              <div className="owners-search-bar">
                <SearchIcon />
                <input
                  type="text"
                  className="sheet-search-input"
                  placeholder="नाम, खाता या खसरा फ़िल्टर करें..."
                  value={filterText}
                  onChange={(e) => {
                    setFilterText(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                />
                {filterText && (
                  <button
                    type="button"
                    className="sheet-search-clear"
                    onClick={() => {
                      setFilterText('');
                      setVisibleCount(PAGE_SIZE);
                    }}
                    aria-label="Clear filter"
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>
            )}

            {filteredResults.length === 0 ? (
              <div className="results-state-card">
                <p className="results-state-text">
                  &quot;{filterText}&quot; से मेल खाने वाला कोई परिणाम नहीं मिला
                </p>
              </div>
            ) : (
              <>
                <div className="results-list">
                  {visibleResults.map((result, index) => (
                    <button
                      key={result.unique_code || `${result.khata_number || 'row'}-${index}`}
                      type="button"
                      className="result-card"
                      onClick={() => onResultClick(result)}
                    >
                      <div className="result-card-header">
                        <div className="result-index-badge">{index + 1}</div>
                        <div className="result-title-block">
                          {result.name ? (
                            <>
                              <span className="result-name">{result.name}</span>
                              {result.father && (
                                <span className="result-father">s/o {result.father}</span>
                              )}
                            </>
                          ) : (
                            <span className="result-name">
                              खाता संख्या: {result.khata_number || 'N/A'}
                            </span>
                          )}
                        </div>
                        <ChevronRightIcon />
                      </div>

                      <div className="result-details">
                        <div className="detail-item">
                          <span className="detail-label">खाता संख्या</span>
                          <span className="detail-value">{result.khata_number || 'N/A'}</span>
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">खसरा संख्या</span>
                          <span className="detail-value">{result.khasra_no || 'N/A'}</span>
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">क्षेत्रफल (हे०)</span>
                          <span className="detail-value">{result.area || 'N/A'}</span>
                        </div>
                        <div className="detail-item">
                          <span className="detail-label">यूनिक कोड</span>
                          <span className="detail-value">{result.unique_code || 'N/A'}</span>
                        </div>
                        {result.land_type && (
                          <div className="detail-item detail-item-full">
                            <span className="detail-label">भूमि का प्रकार</span>
                            <span className="detail-value">{result.land_type}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                {hasMore && (
                  <button
                    type="button"
                    className="load-more-button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    और देखें ({filteredResults.length - visibleCount} शेष)
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SearchResults;
