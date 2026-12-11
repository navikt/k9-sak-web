import { Tag, type TagProps } from '@navikt/ds-react';
import React from 'react';
import styles from './tagContainer.module.css';

interface Props {
  tagVariant: TagProps['variant'];
  size?: 'small' | 'medium';
  icon?: TagProps['icon'];
  children?: React.ReactNode;
}

const TagContainer: React.FC<Props> = ({ children, tagVariant, size = 'small', icon }) => (
  <Tag className={styles.tag} variant={tagVariant} size={size} icon={icon}>
    {children}
  </Tag>
);

export default TagContainer;
