import React from 'react';

const Header = ({ title, subtitle }: { title: string; subtitle?: string }) => {
  return (
    <>
      <h2 className="h2-bold font-heading text-foreground">{title}</h2>
      {subtitle && <p className="p-16-regular mt-3 text-muted-foreground">{subtitle}</p>}
    </>
  );
};

export default Header;
