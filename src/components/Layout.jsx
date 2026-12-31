import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigate, useLocation, useNavigationType } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import districtsData from '../assets/districts.json';
import tehsilsData from '../assets/tehsils.json';

// SVG Icons
export const SearchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
  </svg>
);

export const BackIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </svg>
);

export const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" />
  </svg>
);

export const ChevronRightIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6-6-6z" />
  </svg>
);

export const DeleteIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
  </svg>
);

export const MoreIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
  </svg>
);

export const SunIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z" />
  </svg>
);

export const MoonIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z" />
  </svg>
);

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const [showMenu, setShowMenu] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const menuRef = useRef(null);

  const {
    isSearching,
    setIsSearching,
    searchTerm,
    setSearchTerm,
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    toast,
    clearHistory,
    theme,
    toggleTheme
  } = useBhulekh();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const isMenuVisible = showMenu && location.pathname === '/' && !isSearching;

  const getTransitionClass = () => {
    if (navigationType === 'POP') return 'page-transition page-enter-back';
    if (navigationType === 'PUSH') return 'page-transition page-enter-forward';
    return 'page-transition page-enter-fade';
  };

  const handleBack = () => {
    if (isSearching) {
      setIsSearching(false);
      setSearchTerm('');
    } else {
      navigate(-1);
    }
  };

  const districtMatch = location.pathname.match(/\/district\/([^/]+)/);
  const urlDistrictCode = districtMatch ? districtMatch[1] : null;

  const tehsilMatch = location.pathname.match(/\/tehsil\/([^/]+)/);
  const urlTehsilCode = tehsilMatch ? tehsilMatch[1] : null;

  const resolvedDistrict = selectedDistrict || (urlDistrictCode 
    ? districtsData.find(d => d.district_code_census === urlDistrictCode) 
    : null);

  const resolvedTehsil = selectedTehsil || (urlTehsilCode && urlDistrictCode
    ? (tehsilsData[urlDistrictCode] || []).find(t => t.tehsil_code_census === urlTehsilCode)
    : null);

  const getTitle = () => {
    if (location.pathname.includes('/detail')) return 'भूमि खतौनी';
    if (location.pathname.includes('/results')) return 'खोज परिणाम';
    if (location.pathname.includes('/search')) return 'भूमि खतौनी';
    if (location.pathname.includes('/villages')) return 'ग्राम चुनें';
    if (location.pathname.includes('/tehsils')) return 'तहसील चुनें';
    return 'उत्तर प्रदेश भूमि रिकॉर्ड';
  };

  const getSubTitle = () => {
    if (location.pathname.includes('/detail')) {
      const distName = resolvedDistrict?.district_name || '';
      const tehName = resolvedTehsil?.tehsil_name || '';
      const vilName = selectedVillage?.vname || '';
      return `${distName} » ${tehName} » ${vilName}`;
    }
    if (location.pathname.includes('/results')) return 'भूमि खतौनी';
    if (location.pathname.includes('/search')) {
      const distName = resolvedDistrict?.district_name || '';
      const tehName = resolvedTehsil?.tehsil_name || '';
      const vilName = selectedVillage?.vname || '';
      return `${distName} » ${tehName} » ${vilName}`;
    }
    if (location.pathname.includes('/villages')) {
      const distName = resolvedDistrict?.district_name || '';
      const tehName = resolvedTehsil?.tehsil_name || '';
      return `${distName} » ${tehName} » ग्राम चुनें`;
    }
    if (location.pathname.includes('/tehsils')) {
      const distName = resolvedDistrict?.district_name || '';
      return `${distName} » तहसील चुनें`;
    }
    return 'स्थान चुनें';
  };

  const getPlaceholder = () => {
    if (location.pathname.includes('/villages')) return "ग्राम खोजें...";
    if (location.pathname.includes('/tehsils')) return "तहसील खोजें...";
    return "जिला खोजें...";
  };

  const showSearchIcon =
    !isSearching &&
    location.pathname !== '/' &&
    !location.pathname.includes('/search') &&
    !location.pathname.includes('/results');
  const showBackIcon = location.pathname !== '/' || isSearching;

  return (
    <div className="android-app-container">
      <header className={`app-bar ${isSearching ? 'searching' : ''}`}>
        {isSearching ? (
          <>
            <button className="icon-button" onClick={handleBack} aria-label="Go back">
              <BackIcon />
            </button>
            <input
              autoFocus
              className="search-input"
              placeholder={getPlaceholder()}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button className="icon-button" onClick={() => setSearchTerm('')} aria-label="Clear search">
                <CloseIcon />
              </button>
            )}
          </>
        ) : (
          <>
            {showBackIcon && (
              <button className="icon-button" onClick={handleBack} aria-label="Go back">
                <BackIcon />
              </button>
            )}
            <h1 className="app-title" style={{ marginLeft: showBackIcon ? '0' : '16px', marginBottom: '0', paddingBottom: '0' }}>
              {getTitle()}<span style={{ fontSize: '0.9rem', marginTop: '0', display: 'block' }}>{getSubTitle()}</span>
            </h1>
            {showSearchIcon && (
              <button className="icon-button" onClick={() => setIsSearching(true)} aria-label="Search">
                <SearchIcon />
              </button>
            )}
            {location.pathname === '/' && !isSearching && (
              <>
                <button
                  className="icon-button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  title={theme === 'dark' ? 'लाइट मोड' : 'डार्क मोड'}
                >
                  {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </button>
                <div className="menu-container" ref={menuRef}>
                  <button className="icon-button" onClick={() => setShowMenu(!showMenu)} aria-label="More options">
                    <MoreIcon />
                  </button>
                  {isMenuVisible && (
                    <div className="dropdown-menu">
                      <button className="menu-item" onClick={() => {
                        setShowMenu(false);
                        setShowConfirm(true);
                      }}>
                        <DeleteIcon />
                        <span>Clear History</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </header>

      <main className="list-container">
        <div key={location.pathname} className={getTransitionClass()}>
          {children}
        </div>
      </main>

      {toast.show && (
        <div className="toast-message">
          {toast.message}
        </div>
      )}

      {showConfirm && (
        <div className="confirm-dialog-overlay" onClick={() => setShowConfirm(false)}>
          <div className="confirm-dialog-content" onClick={e => e.stopPropagation()}>
            <h3 className="confirm-dialog-title">Clear History</h3>
            <p className="confirm-dialog-message">
              Are you sure you want to clear history? This action cannot be undone.
            </p>
            <div className="confirm-dialog-actions">
              <button className="confirm-button secondary" onClick={() => setShowConfirm(false)}>
                Cancel
              </button>
              <button className="confirm-button primary" onClick={() => {
                clearHistory();
                setShowConfirm(false);
              }}>
                Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
