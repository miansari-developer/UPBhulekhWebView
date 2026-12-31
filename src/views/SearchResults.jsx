import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { ChevronRightIcon, SearchIcon } from '../components/Layout';

const DocumentIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
  </svg>
);

const SearchResults = () => {
  const { districtCode, tehsilCode, villageCode } = useParams();
  const {
    isSearchingResults,
    searchResults,
    viewDetail,
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    setSelectedResult
  } = useBhulekh();
  const navigate = useNavigate();

  useEffect(() => {
    if (!selectedVillage) {
      navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/search`);
    }
  }, [selectedVillage, navigate, districtCode, tehsilCode, villageCode]);

  const onResultClick = async (result) => {
    setSelectedResult(result);
    const success = await viewDetail(result);
    if (success) {
      navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/detail`);
    }
  };

  const validResults = searchResults.filter(Boolean);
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
                  {validResults.length} परिणाम मिले
                </h2>
                <p className="page-section-subtitle">
                  {locationSummary || 'विवरण देखने के लिए किसी कार्ड पर टैप करें'}
                </p>
              </div>
            </div>

            <div className="results-list">
              {validResults.map((result, index) => (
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
          </>
        )}
      </div>
    </div>
  );
};

export default SearchResults;
