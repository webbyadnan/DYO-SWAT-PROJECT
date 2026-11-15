import { Link } from "react-router-dom";
import type { FacebookHighlight } from "../../data/newsData";

export default function FacebookPostCard({ post }: { post: FacebookHighlight }) {
  return (
    <article className="facebook-post">
      <div className="facebook-post__meta">
        <span>Facebook highlight</span>
        <span>Managed import</span>
      </div>
      <h3>{post.title}</h3>
      <p>{post.text}</p>
      {post.link ? <Link to={post.link.to}>{post.link.label}</Link> : <span className="link-pending">{post.pendingLabel}</span>}
    </article>
  );
}
