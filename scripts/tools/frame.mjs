// The diagonal cuts share a 45-degree slope at every size.
export function frame(width, height, body, title) {
  const cut = Math.round(width * .032);
  const edge = `M${cut} 0H${width}V${height-cut}L${width-cut} ${height}H0V${cut}Z`;
  const key = Math.max(2, width / 410);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">
<title>${title}</title>
<defs><clipPath id="outer"><path d="${edge}"/></clipPath></defs>
<g clip-path="url(#outer)">
${body}
<path d="${edge}" fill="none" stroke="#a38b69" stroke-opacity=".72" stroke-width="${key}"/>
<path d="M0 ${cut}L${cut} 0h${cut*1.35}L${cut} ${key*2}L${key*2} ${cut}L0 ${cut*2.35}Z" fill="#f63646"/>
<path transform="translate(${width} ${height}) rotate(180)" d="M0 ${cut}L${cut} 0h${cut*1.35}L${cut} ${key*2}L${key*2} ${cut}L0 ${cut*2.35}Z" fill="#f63646"/>
</g></svg>\n`;
}
