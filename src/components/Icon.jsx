import React from 'react';
import { sectorOf } from '../lib/sectors';

// Bootstrap Icons: <Icon name="compass" />  (https://icons.getbootstrap.com)
export const Icon = ({ name, className = '' }) => <i className={`bi bi-${name} ${className}`} aria-hidden="true" />;

// The icon for a sector (stay / transport / activity / local)
export const SectorIcon = ({ sector, className = '' }) => <Icon name={sectorOf(sector).bi} className={className} />;
