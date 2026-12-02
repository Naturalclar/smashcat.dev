import { tools } from '../data/profile.ts'
import { Section } from './Section.tsx'

export function Tools() {
  return (
    <Section title="Tools">
      <ul className="tools">
        {tools.map((tool) => (
          <li key={tool.href}>
            <a className="tool" href={tool.href}>
              {tool.image ? (
                // 直下の name が同じ内容を伝えるので、画像は装飾扱い (alt 空) にする。
                <img
                  className="thumb"
                  src={tool.image}
                  alt=""
                  width={1200}
                  height={630}
                  loading="lazy"
                />
              ) : (
                <span className="thumb thumb--empty" aria-hidden="true">
                  {tool.name}
                </span>
              )}
              <div className="body">
                <span className="name">{tool.name}</span>
                <p className="desc">{tool.description}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  )
}
