import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { ChevronRightIcon, SearchIcon, CloseIcon } from '../components/Layout';

const PeopleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
  </svg>
);

const AllOwners = () => {
  const { districtCode, tehsilCode, villageCode } = useParams();
  const {
    allOwners,
    isFetchingOwners,
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    performSearch,
    showToast
  } = useBhulekh();
  const navigate = useNavigate();
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    if (!selectedVillage) {
      navigate('/');
    }
  }, [selectedVillage, navigate]);

  const filteredOwners = useMemo(() => {
    const query = filterText.trim();
    if (!query) return allOwners;
    const lowerQuery = query.toLowerCase();

    return allOwners.filter((owner) => {
      const name = String(owner?.name || '');
      const father = String(owner?.father || '');
      const code = String(owner?.village_code_census || '');
      return (
        name.toLowerCase().includes(lowerQuery) ||
        name.includes(query) ||
        father.toLowerCase().includes(lowerQuery) ||
        father.includes(query) ||
        code.includes(query)
      );
    });
  }, [allOwners, filterText]);

  const onOwnerClick = (owner) => {
    const ownerName = owner?.name?.trim();
    if (!ownerName) {
      showToast('खातेदार का नाम उपलब्ध नहीं है');
      return;
    }

    const targetVillageCode = owner.village_code_census || villageCode;
    performSearch('name', ownerName);
    navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${targetVillageCode}/results`);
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
        {isFetchingOwners ? (
          <div className="results-state-card">
            <div className="loading-container">
              <div className="spinner" />
              <p className="results-state-text">सभी खातेदार लोड हो रहे हैं...</p>
            </div>
          </div>
        ) : allOwners.length === 0 ? (
          <div className="results-state-card">
            <div className="results-empty-icon">
              <PeopleIcon />
            </div>
            <h3 className="results-empty-title">कोई खातेदार नहीं मिला</h3>
            <p className="results-state-text">
              इस ग्राम में कोई खातेदार रिकॉर्ड उपलब्ध नहीं है
            </p>
            <button
              type="button"
              className="submit-button results-retry-button"
              onClick={() => navigate(-1)}
            >
              वापस जाएं
            </button>
          </div>
        ) : (
          <>
            <div className="page-section-header">
              <div className="page-section-icon">
                <PeopleIcon />
              </div>
              <div className="page-section-text">
                <h2 className="page-section-title">
                  {filteredOwners.length} खातेदार
                </h2>
                <p className="page-section-subtitle">
                  {locationSummary || 'खतौनी देखने के लिए किसी खातेदार पर टैप करें'}
                </p>
              </div>
            </div>

            <div className="owners-search-bar">
              <SearchIcon />
              <input
                type="text"
                className="sheet-search-input"
                placeholder="नाम या पिता के नाम से खोजें..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
              {filterText && (
                <button
                  type="button"
                  className="sheet-search-clear"
                  onClick={() => setFilterText('')}
                  aria-label="Clear search"
                >
                  <CloseIcon />
                </button>
              )}
            </div>

            {filteredOwners.length === 0 ? (
              <div className="results-state-card">
                <p className="results-state-text">
                  &quot;{filterText}&quot; से मेल खाने वाला कोई खातेदार नहीं मिला
                </p>
              </div>
            ) : (
              <div className="owners-list">
                {filteredOwners.map((owner, index) => {
                  const key = `${owner.name || 'owner'}-${owner.father || ''}-${owner.village_code_census || index}-${index}`;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="owner-card"
                      onClick={() => onOwnerClick(owner)}
                    >
                      <div className="result-index-badge">{index + 1}</div>
                      <div className="owner-card-content">
                        <span className="owner-name">{owner.name || 'N/A'}</span>
                        {owner.father && (
                          <span className="owner-father">पिता/पति: {owner.father}</span>
                        )}
                        {owner.village_code_census && (
                          <span className="owner-meta">ग्राम कोड: {owner.village_code_census}</span>
                        )}
                      </div>
                      <ChevronRightIcon />
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AllOwners;
