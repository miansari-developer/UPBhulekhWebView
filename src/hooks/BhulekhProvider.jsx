import { useBhulekhViewModel } from '../viewmodels/useBhulekhViewModel';
import { BhulekhContext } from './useBhulekh';

export const BhulekhProvider = ({ children }) => {
  const viewModel = useBhulekhViewModel();
  return (
    <BhulekhContext.Provider value={viewModel}>
      {children}
    </BhulekhContext.Provider>
  );
};
