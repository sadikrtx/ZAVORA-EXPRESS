# MASTER PROMPT: ZAVORA EXPRESS – COMPLETE MARKETPLACE DESIGN & CUSTOMIZATION SYSTEM

## 1. Main Objective

I want to completely redesign and expand the existing **Marketplace Footer CMS** section inside the **Super Admin Dashboard → Store Settings**.

### Navigation Changes
- Existing menu name: Marketplace Footer CMS
- New menu name: **Marketplace Design**
- Location: Super Admin Dashboard → Store Settings → Marketplace Design

IMPORTANT: Do not create a separate, duplicate menu. Rename and upgrade the existing Marketplace Footer CMS module into a complete Marketplace Design Management System.

The new Marketplace Design section must provide complete control over the visual appearance, layout, content placement, product presentation, filtering system, and footer of the entire ZAVORA Express marketplace.

This is a full marketplace customization system, not just a footer editor.

---

## 2. IMPORTANT DEVELOPMENT RULES

Before making any changes:

1. Carefully inspect the existing project structure and understand the current implementation.
2. Inspect the existing Marketplace Footer CMS, Store Settings, marketplace frontend, product components, category components, and related configurations.
3. Review the existing database structure and available marketplace content.
4. Reuse existing data, content, components, functions, and configurations wherever possible.
5. Match the existing ZAVORA Express branding, typography, colors, spacing, and UI design.
6. Preserve all existing marketplace content and functionality.

### Strict Restrictions
- Do NOT modify or rewrite unrelated code.
- Do NOT delete existing features.
- Do NOT change authentication, authorization, roles, permissions, order processing, checkout, payment, product management, or reseller functionality.
- Do NOT break existing APIs, database connections, Firebase/Supabase configurations, or existing routes.
- Do NOT create duplicate database tables or duplicate configurations unnecessarily.
- Do NOT replace existing content with dummy data.
- Do NOT overwrite existing marketplace content.
- Do NOT make destructive database migrations.

Only modify the components and files necessary to implement this feature.

All existing marketplace content must remain intact and should be reused wherever applicable.

---

# 3. MARKETPLACE DESIGN – MAIN DASHBOARD

Create a professional, modern, organized, and responsive design management interface.

The Marketplace Design dashboard should contain the following main sections:

1. Header Design
2. Hero Section Design
3. Homepage Body Design
4. Category Design
5. Product Section Design
6. Product Card Design
7. Product Filtering Design
8. Navigation Design
9. Footer Design
10. Content Pages Management
11. Typography & Global Styling
12. Responsive Design Settings

Use a clean sidebar, organized settings panels, preview areas, and save/publish controls.

Each section should have its own configuration panel.

Provide a live marketplace preview so the Super Admin can understand how the changes will appear on the actual storefront.

# 4. HEADER DESIGN

Create a dedicated Header Design section.

Include customization options for:

- Marketplace logo
- Logo size and positioning
- Header background color
- Header text color
- Header height
- Header layout
- Search bar design
- Search bar placeholder text
- Search bar width and positioning
- All Categories button
- Navigation menu
- Account/Login button
- Wishlist icon
- Cart icon
- Notification indicators
- Mobile header layout
- Sticky header ON/OFF
- Header shadow and border
- Desktop and mobile variations

Allow the Super Admin to customize the appearance and visibility of individual header elements.

# 5. HERO SECTION DESIGN

Create a complete Hero Section customization system.

Include:

### Hero Slider
- Enable/Disable slider
- Add multiple slides
- Upload or replace slide images
- Desktop banner image
- Mobile banner image
- Slide title
- Subtitle and description
- Button text
- Button link
- Background color
- Text alignment
- Text positioning
- Image positioning
- Slide order
- Auto-slide ON/OFF
- Slide transition effects
- Slide duration
- Navigation arrows
- Pagination dots

### Hero Layout
Provide different layout options:

- Full-width slider
- Split image and text
- Banner with overlay text
- Promotional banner
- Multiple promotional banners

Allow adding, editing, deleting, enabling, disabling, and rearranging slides.

# 6. HOMEPAGE BODY / SECTION MANAGEMENT

Create a complete homepage section management system.

The Super Admin must be able to control which sections appear on the marketplace homepage and in what order.

Include the following sections:

- Featured Products
- Trending Products
- Best Selling Products
- New Arrivals
- Recommended Products
- Popular Categories
- Flash Sale
- Special Offers
- Discount Products
- Top Rated Products
- Recently Viewed Products
- Featured Brands
- Promotional Banners
- Shop by Category
- Featured Collections
- Recently Added Products

### Section Controls

For every section, provide:

- Enable/Disable
- Section title
- Section subtitle
- Section description
- Section layout
- Number of products to display
- Product selection method
- Manual product selection where applicable
- Automatic product selection where applicable
- Number of columns
- Product card style
- Background color
- Section spacing
- View All button
- View All link
- Desktop and mobile layout

### Section Ordering

Allow the Super Admin to drag and drop sections to rearrange their positions.

For example:

Hero Slider → Popular Categories → Flash Sale → Featured Products → Trending Products → Best Selling → New Arrivals → Promotional Banner → Footer.

The actual order must be configurable.

Do not hardcode the homepage section order.

# 7. CATEGORY DESIGN

Create a dedicated Category Design section.

Allow customization of:

- All Categories layout
- Category navigation style
- Category grid
- Category list
- Category carousel
- Category cards
- Category images
- Category icons
- Category names
- Number of columns
- Category image ratio
- Category card background
- Category spacing
- Subcategory display
- Category hover effects
- Mobile category layout

Provide multiple ready-made category styles.

The Super Admin should be able to select a recommended style and customize it.

Existing marketplace categories and subcategories must remain unchanged.

# 8. PRODUCT SECTION DESIGN

Create customization options for all product display sections.

Include:

- Featured Products
- Trending Products
- Best Selling Products
- New Arrivals
- Recommended Products
- Discount Products
- Related Products
- Recently Viewed Products
- Similar Products

Allow the Super Admin to control product layout, columns, spacing, product image size, product image ratio, section titles, and display limits.

# 9. PRODUCT CARD DESIGN

This is one of the most important sections.

Create a complete Product Card Style Management System.

Provide multiple professional, ready-made product card designs.

Examples:

1. Modern Minimal Card
2. Classic E-commerce Card
3. Compact Product Card
4. Premium Product Card
5. Image-Focused Card
6. Detailed Product Card
7. Horizontal Product Card
8. Grid Product Card
9. Fashion Store Card
10. Electronics Store Card

### Product Card Elements

Allow individual customization of:

- Product image
- Product name
- Product description
- Regular price
- Discounted price
- Discount percentage
- Stock status
- Product rating
- Review count
- Product badges
- New Arrival badge
- Best Seller badge
- Featured badge
- Wishlist button
- Quick View button
- Add to Cart button
- Product Details button
- Order Now button
- Buy Now button
- Compare button

### Button Customization

Allow the Super Admin to choose which button appears on the product card.

For example:

- View Details
- Quick View
- Add to Cart
- Order Now
- Buy Now

Provide options for:

- Button text
- Button color
- Button background
- Button size
- Button position
- Button shape
- Button visibility
- Hover effects

Allow multiple buttons where the selected card style supports them.

Do not make all buttons mandatory.

### Product Image Settings

- Image aspect ratio
- Image height
- Image fit
- Image background
- Hover image effect
- Secondary image on hover
- Image border radius

Provide a live product card preview using existing marketplace product information.

Changing the card design must not change actual product data or purchasing functionality.

# 10. PRODUCT FILTERING SYSTEM

Create a complete Product Filter Design & Configuration section.

The Super Admin must be able to enable or disable individual filters.

Include:

### Price Filter
- Enable/Disable
- Minimum price
- Maximum price
- Dynamic price range
- Minimum and maximum slider values
- Price range slider
- Manual price input
- Currency display

The price slider must allow customers to adjust the minimum and maximum price interactively.

### Other Available Filters

- All Categories
- Subcategories
- Price
- Brand
- Product Rating
- Availability
- In Stock
- Out of Stock
- Discount
- Product Condition
- Color
- Size
- Material
- Weight
- Product Type
- Seller
- Delivery Availability
- Location
- Product Attributes

### Filter Display Settings

Allow configuration of:

- Sidebar filter
- Horizontal filter bar
- Dropdown filters
- Expandable filter groups
- Checkbox filters
- Radio button filters
- Range sliders
- Searchable filter options
- Clear All Filters button
- Apply Filters button
- Active filter tags
- Filter group ordering

Allow the Super Admin to:

- Enable/Disable each filter
- Change filter label
- Change filter position
- Set default expanded/collapsed state
- Choose filter display type
- Rearrange filter order

IMPORTANT: Only show filters that are relevant and supported by existing product data. Do not generate fake filter values or unsupported filtering functionality.

# 11. FOOTER DESIGN

Create a complete Footer Design Management section.

The footer must support customization of all its content and visual elements.

### Footer Branding
- Marketplace logo
- Footer logo size
- Marketplace description
- Footer background
- Text color
- Link color
- Footer layout

### Social Media
Allow adding, editing, removing, enabling, and disabling:

- Facebook
- Instagram
- YouTube
- TikTok
- LinkedIn
- WhatsApp
- Other custom social links

Allow uploading or selecting social icons and entering their URLs.

### Footer Columns

**Column 1: Quick Links**
- Home
- About Us
- Contact Us
- All Products
- Categories
- Offers
- Track Order

**Column 2: Categories**
- Dynamically display marketplace categories
- Allow manual category selection
- Control the number of displayed categories

**Column 3: My Account**
- My Profile
- My Orders
- My Wishlist
- Shopping Cart
- Track My Order
- Login/Register

**Column 4: Legal & Policies**
- Privacy Policy
- Terms & Conditions
- Return & Refund Policy
- Shipping Policy
- Cancellation Policy
- Cookie Policy

### Additional Footer Settings

- Newsletter subscription
- Contact information
- Email address
- Phone number
- Business address
- Payment method icons
- Copyright text
- Bottom footer bar
- Footer column ordering
- Mobile footer layout
- Accordion footer on mobile
- Custom footer links

All links must connect to the correct existing pages or routes.

# 12. CONTENT PAGES MANAGEMENT

Create a dedicated Content Pages section inside Marketplace Design.

This section will manage all marketplace legal, informational, and policy pages.

### Default Pages

- About Us
- Contact Us
- Privacy Policy
- Terms & Conditions
- Return & Refund Policy
- Shipping Policy
- Cancellation Policy
- Cookie Policy
- FAQ
- Payment Policy

Allow the Super Admin to create custom pages as well.

### Rich Text Editor

This is a very important requirement.

Create a professional rich-text editor for writing and editing page content.

The editor should support:

- Bold
- Italic
- Underline
- Strikethrough
- Headings (H1, H2, H3, H4, H5, H6)
- Paragraphs
- Text alignment
- Bullet lists
- Numbered lists
- Indentation
- Text color
- Text highlighting
- Font family
- Font size
- Font weight
- Hyperlinks
- Images
- Tables
- Blockquotes
- Horizontal dividers
- Undo/Redo
- Copy/Paste
- Clear formatting

### Copy-Paste Preservation

CRITICAL REQUIREMENT:

When the Super Admin copies formatted content from ChatGPT, Microsoft Word, Google Docs, or another rich-text editor and pastes it into the content editor, the formatting should be preserved as much as technically possible.

For example:

If the copied content contains:
- Bold headings
- Italic words
- Numbered lists
- Bullet lists
- Highlighted text
- Paragraph spacing
- Links
- Tables

The editor must preserve these formatting styles instead of converting everything into plain text.

Support rich-text clipboard input and sanitize pasted HTML safely while preserving allowed formatting.

### Page Settings

For each content page provide:

- Page title
- Page slug
- Rich-text content editor
- SEO title
- SEO description
- Page visibility
- Published/Draft status
- Last updated date
- Preview option
- Save Draft
- Publish
- Unpublish

Existing content must be preserved.

Do not replace existing policy content with generic placeholder text.

# 13. TYPOGRAPHY & GLOBAL STYLING

Create a global styling configuration section.

Allow customization of:

- Primary color
- Secondary color
- Accent color
- Background color
- Text color
- Heading color
- Border color
- Primary font family
- Secondary font family
- Heading font size
- Body font size
- Button typography
- Border radius
- Card radius
- Section spacing
- Global container width
- Shadow styles

Ensure consistency across all marketplace pages.

# 14. RESPONSIVE DESIGN

All marketplace design settings must support:

- Desktop
- Tablet
- Mobile

Allow separate configurations where necessary.

Ensure the actual marketplace remains responsive and usable on all screen sizes.

Do not break the existing mobile navigation, product grid, cart, checkout, or customer experience.

# 15. LIVE PREVIEW SYSTEM

Add a professional live preview feature.

The Super Admin should be able to see how the marketplace looks after changing design settings.

Provide:

- Desktop preview
- Tablet preview
- Mobile preview

Preview changes before publishing.

Use a safe draft/publish system.

Changes should not become publicly visible until the Super Admin confirms publishing, unless the existing system already uses a different established workflow.

# 16. SAVE, PUBLISH & CONFIGURATION MANAGEMENT

Implement a reliable settings management system.

Requirements:

- Save individual section settings
- Save all settings
- Save as draft
- Preview changes
- Publish changes
- Restore previous configuration where possible
- Loading indicators
- Success notifications
- Error notifications
- Unsaved changes warning

Avoid unnecessary database writes.

Store settings using the existing database architecture and reuse existing configuration structures wherever appropriate.

# 17. USER INTERFACE & EXPERIENCE

The entire Marketplace Design management interface must match the existing ZAVORA Express Super Admin Dashboard.

Design requirements:

- Modern professional admin interface
- Clean navigation
- Organized configuration panels
- Consistent spacing
- Clear section labels
- Professional icons
- Responsive settings panels
- Easy-to-use toggles
- Dropdown selectors
- Color pickers
- Range sliders
- Drag-and-drop ordering
- Live previews

Avoid overcrowded settings panels.

Use expandable settings groups to keep the interface organized.

Make the system easy to understand even for a non-technical administrator.

---

# 18. FINAL IMPLEMENTATION REQUIREMENTS

Before completing the implementation, verify the following:

1. Marketplace Footer CMS has been upgraded and renamed to Marketplace Design.
2. The new menu is located under Store Settings.
3. The Super Admin can manage the entire marketplace design.
4. Header, Hero, Body, Categories, Product Sections, Product Cards, Filters, Footer, and Content Pages are configurable.
5. Rich-text editing and formatted copy-paste work correctly.
6. Existing marketplace products and categories remain intact.
7. Existing product buttons and purchasing functions continue working.
8. All existing routes and permissions remain functional.
9. Desktop, tablet, and mobile previews work.
10. Save and Publish functionality works correctly.
11. No unrelated features or existing code have been unnecessarily modified.
12. No duplicate modules or configurations have been created.

Finally, provide a brief implementation summary listing:
- Components/files modified
- Existing components reused
- Database changes, if any
- New features implemented
- Features requiring further integration

**FINAL INSTRUCTION: Build this as a complete, production-ready Marketplace Design Management System for ZAVORA Express. Preserve the existing marketplace identity, content, architecture, and functionality. Do not turn this into a generic theme editor or a simple footer CMS.**