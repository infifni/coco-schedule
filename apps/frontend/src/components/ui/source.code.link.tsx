import React, { FC } from 'react';
import clsx from 'clsx';

// AGPL-3.0 section 13: every user interacting with this modified version over
// the network must be offered its Corresponding Source. Override the default
// with NEXT_PUBLIC_SOURCE_CODE_URL at build time if the repository moves.
export const SOURCE_CODE_URL =
  process.env.NEXT_PUBLIC_SOURCE_CODE_URL ||
  'https://github.com/infifni/coco-schedule';

export const SourceCodeLink: FC<{ compact?: boolean; className?: string }> = ({
  compact,
  className,
}) => {
  return (
    <a
      href={SOURCE_CODE_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Coco Schedule is free software based on Postiz, licensed under AGPL-3.0. Get the source code."
      className={clsx(
        'underline-offset-2 hover:underline opacity-70 hover:opacity-100',
        compact ? 'text-[10px] text-center leading-[1.3]' : 'text-[12px]',
        className
      )}
    >
      {compact ? (
        <>
          Source
          <br />
          AGPL
        </>
      ) : (
        'Source code (AGPL-3.0), based on Postiz'
      )}
    </a>
  );
};
