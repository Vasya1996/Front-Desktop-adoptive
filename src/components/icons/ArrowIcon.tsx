import React from 'react';

interface ArrowIconProps extends React.SVGProps<SVGSVGElement> {
  color?: string;
}

// ArrowIcon component
export const ArrowIcon: React.FC<ArrowIconProps> = ({ color = 'white', ...props }) => (
  <svg
    width="8"
    height="14"
    viewBox="0 0 8 14"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M0.292536 13.5635C0.105166 13.3758 -9.20296e-05 13.1213 -9.20296e-05 12.8559C-9.20296e-05 12.5906 0.105166 12.3361 0.292536 12.1484L5.23986 7.19494L0.292536 2.24142C0.110476 2.05269 0.00973701 1.79991 0.0120139 1.53752C0.0142913 1.27514 0.119403 1.02415 0.304711 0.838611C0.490019 0.653071 0.740696 0.547829 1.00275 0.545548C1.26481 0.543269 1.51727 0.644135 1.70577 0.826422L7.35972 6.48744C7.54709 6.6751 7.65234 6.92958 7.65234 7.19494C7.65234 7.46029 7.54709 7.71478 7.35972 7.90244L1.70577 13.5635C1.51835 13.7511 1.26417 13.8564 0.999154 13.8564C0.734133 13.8564 0.479963 13.7511 0.292536 13.5635Z"
      fill={color}
    />
  </svg>
);

export default ArrowIcon;
