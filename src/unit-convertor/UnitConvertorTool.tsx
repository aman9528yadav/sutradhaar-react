import React from 'react';
import UnitConvertor from './unit-convertor';

interface UnitConvertorToolProps {
  onBack?: () => void;
  isDark?: boolean;
}

const UnitConvertorTool: React.FC<UnitConvertorToolProps> = ({ onBack, isDark }) => {
  return <UnitConvertor onBack={onBack} isDark={isDark} />;
};

export default UnitConvertorTool;
