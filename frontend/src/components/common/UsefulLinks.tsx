import { Link } from "react-router-dom";
import { FiChevronRight } from "react-icons/fi";

const UsefulLinks = () => {
  const linkGroups = [
    {
      title: "Explore",
      links: [
        { to: "/destinations", text: "Destinations" },
        { to: "/destinations#coupons", text: "Offers & Deals" },
        { to: "/treks", text: "Quick Bookings" },
        { to: "/marketplace", text: "Local Guides" },
      ],
    },
    {
      title: "Company",
      links: [
        { to: "/about", text: "About Us" },
        { to: "/contact", text: "Contact Us" },
        { to: "/blogs", text: "Blog" },
        { to: "/login", text: "My Account" },
      ],
    },
  ];

  return (
    <div className="footer-links-wrapper" id="footer-useful-links">
      {linkGroups.map((group) => (
        <div key={group.title} className="footer-link-group">
          <h3 className="footer-section-title">
            <span className="footer-title-accent">{group.title.split(" ")[0]}</span>{" "}
            {group.title.split(" ").slice(1).join(" ")}
          </h3>
          <ul className="footer-link-list">
            {group.links.map((link) => (
              <li key={link.text} className="footer-link-item">
                <Link to={link.to} className="footer-link">
                  <FiChevronRight className="footer-link-icon" size={14} />
                  <span>{link.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default UsefulLinks;
