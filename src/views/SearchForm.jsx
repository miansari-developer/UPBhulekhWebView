import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { SearchIcon, CloseIcon } from '../components/Layout';
import HindiKeyboard from '../components/HindiKeyboard';
import LandTypeKeyboard from '../components/LandTypeKeyboard';

const SEARCH_OPTIONS = [
  { value: 'khasra', label: 'खसरा संख्या' },
  { value: 'khata', label: 'खाता संख्या' },
  { value: 'name', label: 'खातेदार नाम' },
  { value: 'landType', label: 'भूमि श्रेणी' },
  { value: 'allOwner', label: 'सभी खातेदार', fullSpan: true },
];

const getSearchMeta = (searchBy) => {
  if (searchBy === 'khasra') {
    return {
      label: 'खसरा संख्या',
      placeholder: 'खसरा संख्या दर्ज करें',
      type: 'number',
      inputMode: 'numeric',
      readOnly: false
    };
  }
  if (searchBy === 'khata') {
    return {
      label: 'खाता संख्या',
      placeholder: 'खाता संख्या दर्ज करें',
      type: 'number',
      inputMode: 'numeric',
      readOnly: false
    };
  }
  if (searchBy === 'landType') {
    return {
      label: 'भूमि श्रेणी',
      placeholder: 'नीचे से भूमि का प्रकार चुनें',
      type: 'text',
      inputMode: 'none',
      readOnly: true
    };
  }
  return {
    label: 'खातेदार का नाम',
    placeholder: 'खातेदार का नाम दर्ज करें',
    type: 'text',
    inputMode: 'none',
    readOnly: false
  };
};

const SearchForm = () => {
  const { districtCode, tehsilCode, villageCode } = useParams();
  const {
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    searchBy,
    setSearchBy,
    searchValue,
    setSearchValue,
    performSearch,
    fetchAllOwners,
    isSearchingResults,
    isFetchingOwners
  } = useBhulekh();
  const navigate = useNavigate();
  const nameInputRef = useRef(null);

  useEffect(() => {
    if (!selectedVillage) {
      navigate('/');
    }
  }, [selectedVillage, navigate]);

  const onSearch = async (e) => {
    if (e) e.preventDefault();
    if (searchBy === 'allOwner') {
      const success = await fetchAllOwners();
      if (success) {
        navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/owners`);
      }
      return;
    }

    const success = await performSearch();
    if (success) {
      navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/results`);
    }
  };

  const isBusy = isSearchingResults || isFetchingOwners;

  const searchMeta = getSearchMeta(searchBy);

  const handleModeChange = (nextMode) => {
    if (nextMode !== searchBy) {
      setSearchBy(nextMode);
      setSearchValue('');
    }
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
    <div className="search-form-container">
      <div className="search-form-wrapper">
        <div className="page-section-header">
          <div className="page-section-icon">
            <SearchIcon />
          </div>
          <div className="page-section-text">
            <h2 className="page-section-title">खतौनी खोजें</h2>
            <p className="page-section-subtitle">
              {locationSummary || 'खसरा, खाता या खातेदार के नाम से खोजें'}
            </p>
          </div>
        </div>

        <form className="search-form-card" onSubmit={onSearch}>
          <div className="form-group">
            <label className="form-label" htmlFor="fasli-year-select">फसली वर्ष</label>
            <select id="fasli-year-select" className="form-select">
              <option value="999">वर्तमान फसली</option>
            </select>
          </div>

          <div className="form-group">
            <span className="form-label">खोज का विकल्प चुनें</span>
            <div className="search-mode-group" role="tablist" aria-label="खोज का विकल्प">
              {SEARCH_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={searchBy === option.value}
                  className={`search-mode-chip ${searchBy === option.value ? 'active' : ''} ${option.fullSpan ? 'full-span' : ''}`}
                  onClick={() => handleModeChange(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {searchBy === 'allOwner' ? (
            <div className="all-owner-info-box">
              चयनित ग्राम के सभी खातेदारों की सूची देखने के लिए नीचे दिए गए बटन पर टैप करें।
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label" htmlFor="bhulekh-search-input">
                {searchMeta.label}
              </label>
              <div className="form-input-wrapper">
                <input
                  id="bhulekh-search-input"
                  ref={nameInputRef}
                  className="form-input"
                  type={searchMeta.type}
                  placeholder={searchMeta.placeholder}
                  value={searchValue}
                  onChange={(e) => {
                    if (searchBy !== 'landType') {
                      setSearchValue(e.target.value);
                    }
                  }}
                  inputMode={searchMeta.inputMode}
                  readOnly={searchMeta.readOnly}
                  required
                />
                {searchValue && (
                  <button
                    type="button"
                    className="form-input-clear"
                    onClick={() => {
                      setSearchValue('');
                      nameInputRef.current?.focus();
                    }}
                    aria-label="Clear input"
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="submit-button search-submit-button"
            disabled={isBusy}
          >
            {isBusy
              ? 'खोज की जा रही है...'
              : searchBy === 'allOwner'
                ? 'सभी खातेदार देखें'
                : 'खोजें'}
          </button>
        </form>

        {searchBy === 'name' && (
          <HindiKeyboard
            inputRef={nameInputRef}
            value={searchValue}
            onChange={setSearchValue}
          />
        )}

        {searchBy === 'landType' && (
          <LandTypeKeyboard
            value={searchValue}
            onSelect={(item) => setSearchValue(item.land_type)}
          />
        )}
      </div>
    </div>
  );
};

export default SearchForm;
